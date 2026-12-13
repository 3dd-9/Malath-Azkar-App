import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import Azkar from "./pages/Azkar";
import AzkarCategory from "./pages/AzkarCategory";
import Hadith from "./pages/Hadith";
import About from "./pages/About";
import Privacy from "./pages/Privacy";
import PrayerTimes from "./pages/PrayerTimes";
import AdhanWatcher from "./components/AdhanWatcher";
import Statistics from "./pages/Statistics";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/azkar" component={Azkar} />
      <Route path="/azkar/:category" component={AzkarCategory} />
      <Route path="/hadith" component={Hadith} />
      <Route path="/about" component={About} />
      <Route path="/prayer" component={PrayerTimes} />
      <Route path="/privacy" component={Privacy} />
      <Route path="/admin/statistics" component={Statistics} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster />
          <AdhanWatcher />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
