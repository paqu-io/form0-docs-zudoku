import { ShieldCheck } from "zudoku/icons"
import { Tooltip, TooltipContent, TooltipTrigger } from "zudoku/ui/Tooltip"
import { showPreferences } from "vanilla-cookieconsent/dist/cookieconsent.esm.js"
import { DEFAULT_LOCALE } from "../i18n/constants.js"
import { t } from "../utils/i18n.js"
import { useUrlLocale } from "../hooks/use-locale-path.js"
import { BrandIcon, SOCIAL_LINKS } from "./brand-icons.jsx"

const FORM0_ORIGIN = "https://form0.dev"
const PAQU_IO_URL = "https://paqu.io"
const legalLinkClass = "text-xs text-muted-foreground/70 transition-colors hover:text-primary"
const dotClass = "text-xs text-muted-foreground/40"

// form0.dev and paqu.io share the locale-prefix scheme (`/es/privacy`).
function localizedHref(origin, path, locale) {
  if (locale === DEFAULT_LOCALE) return `${origin}${path}`
  return `${origin}/${locale}${path}`
}

export function SiteFooter() {
  const locale = useUrlLocale()
  const year = new Date().getFullYear()

  return (
    <div className="w-full">
      <div className="mx-auto max-w-screen-2xl px-4 py-8 lg:px-8 grid items-center justify-items-center gap-6 xl:gap-y-1.5 xl:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_minmax(0,1fr)]">
        <div aria-hidden="true" className="hidden xl:block xl:col-start-1 xl:row-start-2" />

        <div className="flex min-w-0 w-full flex-col items-center gap-1.5 text-center text-xs xl:contents">
          <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 xl:col-span-3 xl:col-start-1 xl:row-start-1">
            <a
              href={localizedHref(FORM0_ORIGIN, "/privacy", locale)}
              className={legalLinkClass}
              data-umami-event="nav-privacy"
              data-umami-event-location="footer"
            >
              {t("common.footer.privacy", {}, { locale })}
            </a>
            <span aria-hidden="true" className={dotClass}>
              ·
            </span>
            {/* One provider identity for paqu.io and the form0 sites, published on paqu.io. */}
            <a
              href={localizedHref(PAQU_IO_URL, "/legal-notice", locale)}
              target="_blank"
              rel="noopener noreferrer"
              className={legalLinkClass}
              data-umami-event="nav-legal-notice"
              data-umami-event-location="footer"
            >
              {t("common.footer.legalNotice", {}, { locale })}
            </a>
            <span aria-hidden="true" className={dotClass}>
              ·
            </span>
            <button type="button" onClick={() => showPreferences()} className={legalLinkClass}>
              {t("common.footer.manageCookies", {}, { locale })}
            </button>
            <span className="inline-flex items-center gap-2">
              <span aria-hidden="true" className={dotClass}>
                ·
              </span>
              <Tooltip>
                <TooltipTrigger asChild>
                  <a
                    href={`${FORM0_ORIGIN}${locale === DEFAULT_LOCALE ? "/" : `/${locale}`}#faq`}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-describedby="footer-post-quantum-description"
                    className="inline-flex items-center gap-2 text-xs text-muted-foreground/70 transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
                  >
                    <ShieldCheck className="size-3.5 shrink-0" aria-hidden="true" />
                    {t("common.footer.postQuantumTls", {}, { locale })}
                  </a>
                </TooltipTrigger>
                <TooltipContent side="top" sideOffset={6} className="max-w-64">
                  {t("common.footer.postQuantumTlsDescription", {}, { locale })}
                </TooltipContent>
              </Tooltip>
              <span id="footer-post-quantum-description" className="sr-only">
                {t("common.footer.postQuantumTlsDescription", {}, { locale })}
              </span>
            </span>
          </div>

          <p className="flex flex-wrap items-center justify-center gap-x-2 text-xs text-muted-foreground/70 xl:col-start-2 xl:row-start-2">
            <span>{t("common.footer.copyright", { year }, { locale })}</span>
            <span aria-hidden="true" className={dotClass}>
              ·
            </span>
            <span>
              {t("common.footer.madeBy", {}, { locale })}{" "}
              <a
                href={PAQU_IO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary underline underline-offset-4"
              >
                paqu.io
              </a>
            </span>
          </p>
        </div>

        <div className="flex items-center justify-end gap-5 xl:justify-self-end xl:col-start-3 xl:row-start-2">
          {SOCIAL_LINKS.map((social) => (
            <a
              key={social.id}
              href={social.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t("common.footer.socialLabel", { network: social.label }, { locale })}
              title={social.label}
              className="text-muted-foreground/60 transition-colors hover:text-foreground"
              data-umami-event="social-click"
              data-umami-event-network={social.id}
              data-umami-event-location="footer"
            >
              <BrandIcon id={social.id} className="size-5" labelled />
            </a>
          ))}
        </div>
      </div>
    </div>
  )
}
