import { bot,telegram } from './telegram.mjs';
import { origin,env,check } from './store.mjs';
check(bot&&origin.startsWith('https://'),'Lengkapi konfigurasi Telegram dan PUBLIC_URL HTTPS.');
try{
 await telegram('setWebhook',{url:origin+'/hooks/telegram',secret_token:env.TELEGRAM_SECRET,allowed_updates:['message']});
 console.log('Webhook Telegram terdaftar.');
}catch{console.error('Gagal mendaftarkan webhook. Periksa konfigurasi.');process.exitCode=1}
