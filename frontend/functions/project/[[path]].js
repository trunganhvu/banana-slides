import { serveAppShell } from '../_utils/appShell.js';

export async function onRequest(context) {
  return serveAppShell(context);
}
