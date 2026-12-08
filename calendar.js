// calendar.html: where Google sends the owner back after connecting a calendar.
import { $, translator, languageSwitch } from './public.js';

const t = translator({
  en: {
    connected: 'Calendar connected', connectedText: 'Go back to the app and tick the calendars that hold your jobs.',
    cancelled: 'Nothing was connected', cancelledText: 'You left Google’s sign-in before finishing. You can try again from the app.',
    failed: 'That didn’t work', failedText: 'Go back to the app and tap Connect Google Calendar again.',
    open: 'Back to {0}',
  },
  es: {
    connected: 'Calendario conectado', connectedText: 'Vuelve a la app y marca los calendarios donde están tus trabajos.',
    cancelled: 'No se conectó nada', cancelledText: 'Saliste del inicio de sesión de Google antes de terminar. Puedes intentarlo otra vez desde la app.',
    failed: 'No funcionó', failedText: 'Vuelve a la app y toca Conectar Google Calendar otra vez.',
    open: 'Volver a {0}',
  },
});
const asked = new URLSearchParams(location.search).get('result');
const result = ['connected', 'cancelled', 'failed'].includes(asked) ? asked : 'failed';
function draw() {
  $('title').textContent = t(result);
  $('text').textContent = t(`${result}Text`);
  $('open').textContent = t('open', window.FLEET_CONFIG.appName);
  $('open').href = `fleetmarshal://company?calendar=${result}`;
  document.title = t(result);
}
languageSwitch($('lang'), draw);
draw();
