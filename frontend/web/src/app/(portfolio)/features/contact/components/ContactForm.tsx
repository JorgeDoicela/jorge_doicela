'use client';

import { useContact } from '../hooks/useContact';
import { useTranslations } from 'next-intl';
import { Send, Loader2, CheckCircle2, AlertCircle, RefreshCw } from 'lucide-react';

export function ContactForm() {
  const { formData, loading, error, success, handleChange, submitForm, resetForm } = useContact();
  const t = useTranslations('Contact');

  return (
    <div className="w-full bg-surface border border-border-gold rounded-2xl p-6 sm:p-8 transition-colors duration-300">
      <div className="text-left mb-6">
        <h3 className="text-lg sm:text-xl font-light tracking-[0.14em] uppercase text-foreground mb-1.5">
          {t('title')}
        </h3>
        <p className="text-[13px] text-muted font-light leading-relaxed">
          {t('subtitle')}
        </p>
      </div>

      {success && (
        <div className="mb-6 p-5 rounded-xl bg-surface-raised border border-gold-300/40 text-foreground text-center flex flex-col items-center justify-center gap-3 animate-fade-in shadow-sm">
          <div className="flex items-center gap-2 text-[13px]">
            <CheckCircle2 className="w-4 h-4 text-gold-300 shrink-0" />
            <span className="font-light tracking-wide">{t('successMsg')}</span>
          </div>
          <button
            type="button"
            onClick={resetForm}
            className="flex items-center gap-1.5 px-3 py-1 text-xs font-mono uppercase tracking-wider text-gold-300 hover:text-gold-200 border border-gold-300/30 hover:border-gold-300 rounded-md transition-colors duration-200"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{t('sendAnotherBtn')}</span>
          </button>
        </div>
      )}

      {error && (
        <div className="mb-6 p-4 rounded-xl bg-surface-raised border border-red-400/40 text-red-400 text-[13px] text-center flex items-center justify-center gap-2.5 animate-fade-in shadow-sm">
          <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
          <span className="font-light tracking-wide text-[13px]">{error}</span>
        </div>
      )}

      {!success && (
        <form onSubmit={submitForm} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="name" className="block text-[11px] font-mono uppercase tracking-widest text-gold-400/90 mb-1.5 font-medium">
                {t('nameLabel')} *
              </label>
              <input
                type="text"
                id="name"
                name="name"
                value={formData.name}
                onChange={handleChange}
                maxLength={100}
                required
                className="w-full px-4 py-2.5 bg-background/80 border border-border-gold rounded-lg text-foreground placeholder-muted/50 focus:outline-none focus:border-gold-300 focus:ring-1 focus:ring-gold-300 transition-all duration-200 font-mono text-[13px] sm:text-sm"
                placeholder={t('namePlaceholder')}
              />
            </div>

            <div>
              <label htmlFor="email" className="block text-[11px] font-mono uppercase tracking-widest text-gold-400/90 mb-1.5 font-medium">
                {t('emailLabel')} *
              </label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                maxLength={150}
                required
                className="w-full px-4 py-2.5 bg-background/80 border border-border-gold rounded-lg text-foreground placeholder-muted/50 focus:outline-none focus:border-gold-300 focus:ring-1 focus:ring-gold-300 transition-all duration-200 font-mono text-[13px] sm:text-sm"
                placeholder={t('emailPlaceholder')}
              />
            </div>
          </div>

          <div>
            <label htmlFor="subject" className="block text-[11px] font-mono uppercase tracking-widest text-gold-400/90 mb-1.5 font-medium">
              {t('subjectLabel')}
            </label>
            <input
              type="text"
              id="subject"
              name="subject"
              value={formData.subject}
              onChange={handleChange}
              maxLength={200}
              className="w-full px-4 py-2.5 bg-background/80 border border-border-gold rounded-lg text-foreground placeholder-muted/50 focus:outline-none focus:border-gold-300 focus:ring-1 focus:ring-gold-300 transition-all duration-200 font-mono text-[13px] sm:text-sm"
              placeholder={t('subjectPlaceholder')}
            />
          </div>

          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label htmlFor="message" className="block text-[11px] font-mono uppercase tracking-widest text-gold-400/90 font-medium">
                {t('messageLabel')} *
              </label>
              <span className={`text-[11px] font-mono ${formData.message.length > 2800 ? 'text-amber-400 font-semibold' : 'text-muted/70'}`}>
                {formData.message.length} / 3000
              </span>
            </div>
            <textarea
              id="message"
              name="message"
              rows={4}
              value={formData.message}
              onChange={handleChange}
              maxLength={3000}
              required
              className="w-full px-4 py-2.5 bg-background/80 border border-border-gold rounded-lg text-foreground placeholder-muted/50 focus:outline-none focus:border-gold-300 focus:ring-1 focus:ring-gold-300 transition-all duration-200 font-mono text-[13px] sm:text-sm resize-none"
              placeholder={t('messagePlaceholder')}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 py-3 px-6 border border-border-gold/70 bg-surface/90 hover:bg-surface-raised hover:border-gold-300/80 text-foreground font-semibold tracking-[0.18em] uppercase text-[13px] rounded-lg transition-all duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-sm hover:shadow-md"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-gold-300" />
                <span>{t('sendingBtn')}</span>
              </>
            ) : (
              <>
                <Send className="w-3.5 h-3.5 text-gold-300" />
                <span>{t('sendBtn')}</span>
              </>
            )}
          </button>
        </form>
      )}
    </div>
  );
}



