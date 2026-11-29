import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'framer-motion';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'sonner';
import { useClinicalSound } from '@/hooks/useClinicalSound';
import { useTheme } from '@/hooks/useTheme';
import { AppRouter } from '@/routes/AppRouter';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      retry: 1,
    },
  },
});

function AppShellBootstrap() {
  const { resolvedTheme } = useTheme();
  useClinicalSound();
  return (
    <>
      <AppRouter />
      <Toaster
        position="bottom-right"
        theme={resolvedTheme}
        richColors
        toastOptions={{
          className: 'glass-popover',
        }}
      />
    </>
  );
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <AppShellBootstrap />
        </BrowserRouter>
      </QueryClientProvider>
    </MotionConfig>
  );
}

export default App;
