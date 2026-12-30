import { FormEvent, useEffect, useState } from 'react';
import { Check, X } from 'lucide-react';
import { Language } from '../i18n/translations';
import { saveContactMessageInFirestore } from '../services/firestoreService';
import {
  getCooldownMessage,
  getCooldownRemainingSeconds,
  HONEYPOT_WRAPPER_CLASS,
  isReasonableText,
  isValidEmail,
  isValidPhone,
  recordFormSubmission,
  sanitizeSingleLine,
  sanitizeText,
} from '../utils/spamProtection';

interface ContactDrawerProps {
  open: boolean;
  lang: Language;
  onClose: () => void;
}

export function ContactDrawer({ open, lang, onClose }: ContactDrawerProps) {
  const isAr = lang === 'ar';
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      const timer = window.setTimeout(() => {
        setErrorMsg(null);
        if (sent) setSent(false);
      }, 250);
      return () => window.clearTimeout(timer);
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose, sent]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (sending) return;
    setErrorMsg(null);

    // 1. Honeypot: silently succeed without saving anything to Firestore.
    if (website.trim().length > 0) {
      setSent(true);
      setFullName('');
      setEmail('');
      setPhone('');
      setMessage('');
      setWebsite('');
      return;
    }

    // 2. Cooldown: prevent repeated submissions within 30 seconds.
    const waitSeconds = getCooldownRemainingSeconds('contact');
    if (waitSeconds > 0) {
      setErrorMsg(getCooldownMessage(waitSeconds, lang));
      return;
    }

    // 3. Sanitize and validate fields before calling Firestore.
    const cleanName = sanitizeSingleLine(fullName, 120);
    const cleanEmail = sanitizeSingleLine(email, 160).toLowerCase();
    const cleanPhone = sanitizeSingleLine(phone, 32);
    const cleanMessage = sanitizeText(message, 1000);

    if (!isReasonableText(cleanName, 2, 120)) {
      setErrorMsg(
        isAr
          ? 'يرجى إدخال اسم كامل صحيح (حرفان على الأقل).'
          : 'Please enter a valid full name (at least 2 characters).'
      );
      return;
    }
    if (!isValidEmail(cleanEmail)) {
      setErrorMsg(
        isAr
          ? 'يرجى إدخال بريد إلكتروني صحيح.'
          : 'Please enter a valid email address.'
      );
      return;
    }
    if (cleanPhone && !isValidPhone(cleanPhone)) {
      setErrorMsg(
        isAr
          ? 'يرجى إدخال رقم هاتف صحيح (7 إلى 15 رقماً).'
          : 'Please enter a valid phone number (7 to 15 digits).'
      );
      return;
    }
    if (!isReasonableText(cleanMessage, 5, 1000)) {
      setErrorMsg(
        isAr
          ? 'يرجى كتابة رسالة واضحة (5 أحرف على الأقل).'
          : 'Please write a message (at least 5 characters).'
      );
      return;
    }

    setSending(true);
    try {
      await saveContactMessageInFirestore({
        fullName: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        message: cleanMessage,
        source: 'contact',
      });
      recordFormSubmission('contact');
      setSent(true);
      setFullName('');
      setEmail('');
      setPhone('');
      setMessage('');
      setWebsite('');
    } catch (err) {
      const raw = err instanceof Error ? err.message : '';
      if (raw.includes('permission') || raw.includes('PERMISSION_DENIED')) {
        setErrorMsg(
          isAr
            ? 'تعذّر حفظ الرسالة بسبب صلاحيات قاعدة البيانات (Firestore Rules).'
            : 'Unable to save message due to Firestore security rules.'
        );
      } else {
        setErrorMsg(
          raw ||
            (isAr
              ? 'تعذّر إرسال الرسالة حالياً. يرجى المحاولة مرة أخرى.'
              : 'Could not send message right now. Please try again.')
        );
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={isAr ? 'تواصل معنا' : 'Contact us'}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label={isAr ? 'إغلاق' : 'Close'}
        className="absolute inset-0 bg-black/35 backdrop-blur-[2px] dark:bg-black/65"
      />

      <aside className="relative z-10 flex h-full w-full max-w-md flex-col bg-[#F7F8F9] text-[#141414] shadow-2xl dark:bg-[#111214] dark:text-[#F2F3F4]">
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-black/[0.06] px-6 dark:border-white/[0.08]">
          <h2 className="text-[15px] font-medium">
            {isAr ? 'تواصل معنا' : 'Contact Us'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={isAr ? 'إغلاق' : 'Close'}
            className="flex h-10 w-10 items-center justify-center transition-opacity hover:opacity-60 focus-visible:outline-2 focus-visible:outline-current"
          >
            <X className="h-5 w-5 stroke-[1.4]" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-8">
          {sent ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full border border-current/20">
                <Check className="h-6 w-6 stroke-[1.5]" aria-hidden="true" />
              </div>
              <h3 className="mt-6 text-xl font-medium">
                {isAr ? 'تم استلام رسالتك' : 'Message received'}
              </h3>
              <p className="mt-2 max-w-xs text-[13px] font-light leading-relaxed text-[#5C6166] dark:text-[#9BA0A6]">
                {isAr
                  ? 'شكراً لتواصلك معنا. تم حفظ رسالتك وسنرد عليك في أقرب وقت.'
                  : 'Thank you for reaching out. Your message has been saved and we will reply shortly.'}
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-8 flex h-11 w-full items-center justify-center bg-[#141414] text-[13px] text-[#FAF9F7] transition-colors hover:bg-[#281F1B] dark:bg-[#F2F3F4] dark:text-[#111214] dark:hover:bg-white"
              >
                {isAr ? 'العودة إلى المتجر' : 'Return to store'}
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className={HONEYPOT_WRAPPER_CLASS} aria-hidden="true">
                <label htmlFor="contact-website">Website</label>
                <input
                  id="contact-website"
                  name="website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  data-lpignore="true"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                />
              </div>

              <p className="text-[13px] font-light leading-relaxed text-[#5C6166] dark:text-[#9BA0A6]">
                {isAr
                  ? 'أرسل استفسارك حول المقاسات أو الطلبات أو التوصيل، وسنتواصل معك بهدوء واهتمام.'
                  : 'Send us a note about sizing, orders, or delivery and we will get back to you.'}
              </p>

              <div>
                <label
                  htmlFor="contact-name"
                  className="block text-[12px] text-[#5C6166] dark:text-[#9BA0A6]"
                >
                  {isAr ? 'الاسم الكامل' : 'Full name'}
                </label>
                <input
                  id="contact-name"
                  type="text"
                  required
                  maxLength={120}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="mt-1.5 h-11 w-full border-b border-black/20 bg-transparent text-[14px] focus:border-[#141414] focus:outline-none dark:border-white/20 dark:focus:border-[#F2F3F4]"
                />
              </div>

              <div>
                <label
                  htmlFor="contact-email"
                  className="block text-[12px] text-[#5C6166] dark:text-[#9BA0A6]"
                >
                  {isAr ? 'البريد الإلكتروني' : 'Email'}
                </label>
                <input
                  id="contact-email"
                  type="email"
                  required
                  dir="ltr"
                  maxLength={160}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className={`mt-1.5 h-11 w-full border-b border-black/20 bg-transparent text-[14px] placeholder:text-[#9BA0A6] focus:border-[#141414] focus:outline-none dark:border-white/20 dark:placeholder:text-[#666A70] dark:focus:border-[#F2F3F4] ${
                    isAr ? 'text-right' : 'text-left'
                  }`}
                />
              </div>

              <div>
                <label
                  htmlFor="contact-phone"
                  className="block text-[12px] text-[#5C6166] dark:text-[#9BA0A6]"
                >
                  {isAr ? 'رقم الجوال (اختياري)' : 'Phone (optional)'}
                </label>
                <input
                  id="contact-phone"
                  type="tel"
                  dir="ltr"
                  maxLength={24}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="077X XXX XXXX"
                  className={`mt-1.5 h-11 w-full border-b border-black/20 bg-transparent text-[14px] placeholder:text-[#9BA0A6] focus:border-[#141414] focus:outline-none dark:border-white/20 dark:placeholder:text-[#666A70] dark:focus:border-[#F2F3F4] ${
                    isAr ? 'text-right' : 'text-left'
                  }`}
                />
              </div>

              <div>
                <label
                  htmlFor="contact-message"
                  className="block text-[12px] text-[#5C6166] dark:text-[#9BA0A6]"
                >
                  {isAr ? 'الرسالة' : 'Message'}
                </label>
                <textarea
                  id="contact-message"
                  required
                  rows={4}
                  maxLength={1000}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="mt-1.5 w-full resize-none border-b border-black/20 bg-transparent py-2 text-[14px] leading-relaxed focus:border-[#141414] focus:outline-none dark:border-white/20 dark:focus:border-[#F2F3F4]"
                />
              </div>

              {errorMsg && (
                <p
                  role="alert"
                  className="border border-red-600/25 bg-red-500/8 px-4 py-3 text-[13px] text-red-700 dark:text-red-300"
                >
                  {errorMsg}
                </p>
              )}

              <button
                type="submit"
                disabled={sending}
                className="mt-4 flex h-12 w-full items-center justify-center bg-[#141414] text-[14px] text-[#FAF9F7] transition-colors hover:bg-[#281F1B] disabled:opacity-50 dark:bg-[#F2F3F4] dark:text-[#111214] dark:hover:bg-white"
              >
                {sending
                  ? isAr
                    ? 'جارٍ الإرسال...'
                    : 'Sending...'
                  : isAr
                  ? 'إرسال الرسالة'
                  : 'Send Message'}
              </button>
            </form>
          )}
        </div>
      </aside>
    </div>
  );
}
