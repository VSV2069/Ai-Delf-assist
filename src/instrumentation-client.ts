import { z } from "zod";

// Runs before the app becomes interactive. Zod's JIT probes `new Function`,
// which the Content-Security-Policy (no 'unsafe-eval' in production) reports
// as a violation; the interpreted path gives the same results.
z.config({ jitless: true });
