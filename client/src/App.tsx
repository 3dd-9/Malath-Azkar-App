import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import Privacy from "./pages/Privacy";
import PrayerTimes from "./pages/PrayerTimes";
import AdhanWatcher from "./components/AdhanWatcher";
import Statistics from "./pages/Statistics";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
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
