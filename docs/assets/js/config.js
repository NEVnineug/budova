/*
 * Налаштування сайту BUDOVA.
 *
 * formEndpoint — URL, на який надсилаються всі заявки (POST, JSON).
 *   Підійде будь-який приймач: Google Apps Script (запис у таблицю + лист на пошту),
 *   Make/Zapier webhook, Formspree, власний бекенд, що пересилає заявки в Telegram/CRM.
 *   Поки поле порожнє, заявки зберігаються лише в localStorage браузера (для тестування)
 *   і в консолі з'являється попередження.
 *
 * gtmId — ID Google Tag Manager. На оригінальному сайті використовується GTM-MGF2LKSP.
 *   Залиште порожнім на тестовому домені, щоб не змішувати статистику.
 *   Кожна заявка надсилає в dataLayer подію `lead` з полем `lead_type`,
 *   клік по телефону — подію `phone_click`, додавання в кошик — `add_to_cart`.
 */
window.BUDOVA_CONFIG = {
  formEndpoint: '',
  gtmId: '',
  currency: 'грн',
};
