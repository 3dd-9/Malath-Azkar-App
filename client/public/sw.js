/* مَلاذ — service worker: offline support + Web Push reminders */
const VERSION = "v3";
const SHELL_CACHE = `malath-shell-${VERSION}`;
const DATA_CACHE = `malath-data-${VERSION}`;
const PREFS_CACHE = "malath-prefs"; // written by the page, read here on push
const SHELL_FILES = ["/", "/manifest.webmanifest", "/icon-192.png", "/icon.svg", "/prayer-times.json"];

self.addEventListener("install", event => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then(cache => cache.addAll(SHELL_FILES))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches
      .keys()
      .then(keys =>
        Promise.all(
          keys
            .filter(key => key !== SHELL_CACHE && key !== DATA_CACHE && key !== PREFS_CACHE)
            .map(key => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Never touch auth endpoints.
  if (url.pathname.startsWith("/api/oauth")) return;

  // Public azkar list: show the cached copy instantly, refresh in the background.
  if (url.pathname.startsWith("/api/trpc/azkar.list")) {
    event.respondWith(
      caches.open(DATA_CACHE).then(async cache => {
        const cached = await cache.match(request);
        const network = fetch(request)
          .then(response => {
            if (response.ok) cache.put(request, response.clone());
            return response;
          })
          .catch(() => cached);
        return cached || network;
      })
    );
    return;
  }
  if (url.pathname.startsWith("/api/")) return;

  // Prayer table: serve the cached copy at once, refresh it quietly.
  if (url.pathname === "/prayer-times.json") {
    event.respondWith(
      caches.open(DATA_CACHE).then(async cache => {
        const cached = await cache.match(request);
        const network = fetch(request)
          .then(response => {
            if (response.ok) cache.put(request, response.clone());
            return response;
          })
          .catch(() => cached);
        return cached || network;
      })
    );
    return;
  }

  // Page navigations: network first, fall back to the cached app shell.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then(response => {
          const copy = response.clone();
          caches.open(SHELL_CACHE).then(cache => cache.put("/", copy));
          return response;
        })
        .catch(() => caches.match("/"))
    );
    return;
  }

  // Fingerprinted build files and static assets: cache first.
  event.respondWith(
    caches.match(request).then(
      cached =>
        cached ||
        fetch(request).then(response => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(SHELL_CACHE).then(cache => cache.put(request, copy));
          }
          return response;
        })
    )
  );
});

const AZKAR_MESSAGES = {
  morning: { title: "أذكار الصباح", body: "حان وقت أذكار الصباح.", url: "/azkar/morning" },
  evening: { title: "أذكار المساء", body: "حان وقت أذكار المساء.", url: "/azkar/evening" },
  sleep: { title: "أذكار النوم", body: "حان وقت أذكار النوم.", url: "/azkar/sleep" },
};

const PRAYER_TITLES = {
  fajr1: "الأذان الأول للفجر",
  fajr2: "الأذان الثاني للفجر",
  sunrise: "الشروق",
  dhuhr: "صلاة الظهر",
  asr: "صلاة العصر",
  maghrib: "صلاة المغرب",
  isha: "صلاة العشاء",
};

function minutesOf(time) {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

function circularDistance(a, b) {
  const diff = Math.abs(a - b);
  return Math.min(diff, 1440 - diff);
}

function minutesNowIn(timeZone) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const get = type => Number(parts.find(part => part.type === type).value);
  return { month: get("month"), day: get("day"), minutes: get("hour") * 60 + get("minute") };
}

async function loadPrefs() {
  try {
    const cache = await caches.open(PREFS_CACHE);
    const stored = await cache.match("/__prefs");
    return stored ? await stored.json() : null;
  } catch {
    return null;
  }
}

async function loadPrayerTable() {
  try {
    const cache = await caches.open(DATA_CACHE);
    let response = await cache.match("/prayer-times.json");
    if (!response) {
      response = await fetch("/prayer-times.json");
      if (response.ok) await cache.put("/prayer-times.json", response.clone());
    }
    return await response.json();
  } catch {
    return null;
  }
}

// The push carries no payload. Work out what is due by comparing the current time
// with every reminder this device asked for, and show the closest one.
async function currentReminder() {
  const prefs = await loadPrefs();
  if (!prefs) return null;
  let best = null;
  const consider = candidate => {
    if (!best || candidate.distance < best.distance) best = candidate;
  };

  const now = new Date();
  const deviceMinutes = now.getHours() * 60 + now.getMinutes();
  for (const kind of Object.keys(AZKAR_MESSAGES)) {
    if (prefs[kind]) {
      consider({ type: "azkar", kind, distance: circularDistance(minutesOf(prefs[kind]), deviceMinutes) });
    }
  }

  if (Array.isArray(prefs.prayers) && prefs.prayers.length) {
    const table = await loadPrayerTable();
    if (table) {
      const local = minutesNowIn(table.timezone);
      const day = table.days[`${local.month}-${local.day}`] || table.days[`${local.month}-${local.day - 1}`];
      if (day) {
        const times = {
          fajr1: day.f1,
          fajr2: day.f2,
          sunrise: day.sr,
          dhuhr: day.d,
          asr: day.a,
          maghrib: day.m,
          isha: day.i,
        };
        const lead = Number(prefs.lead) || 0;
        for (const key of prefs.prayers) {
          if (!times[key]) continue;
          consider({
            type: "prayer",
            kind: key,
            lead,
            distance: circularDistance(minutesOf(times[key]) - lead, local.minutes),
          });
        }
      }
    }
  }
  return best;
}

self.addEventListener("push", event => {
  event.waitUntil(
    currentReminder().then(reminder => {
      if (reminder && reminder.type === "prayer") {
        const title = PRAYER_TITLES[reminder.kind];
        return self.registration.showNotification(title, {
          body: reminder.lead > 0 ? `بقي ${reminder.lead} دقيقة على ${title}.` : `حان وقت ${title}.`,
          icon: "/icon-192.png",
          badge: "/icon-192.png",
          lang: "ar",
          dir: "rtl",
          tag: `malath-prayer-${reminder.kind}`,
          renotify: true,
          requireInteraction: true,
          vibrate: [200, 100, 200, 100, 200],
          data: { url: "/prayer" },
        });
      }
      const message =
        reminder && reminder.type === "azkar"
          ? AZKAR_MESSAGES[reminder.kind]
          : { title: "مَلاذ", body: "حان وقت الذكر.", url: "/" };
      return self.registration.showNotification(message.title, {
        body: message.body,
        icon: "/icon-192.png",
        badge: "/icon-192.png",
        lang: "ar",
        dir: "rtl",
        tag: reminder ? `malath-${reminder.kind}` : "malath",
        data: { url: message.url },
      });
    })
  );
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  const target = (event.notification.data && event.notification.data.url) || "/";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(clients => {
      for (const client of clients) {
        if ("focus" in client) {
          client.navigate(target);
          return client.focus();
        }
      }
      return self.clients.openWindow(target);
    })
  );
});
