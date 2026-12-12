import { useEffect } from 'react';
import { BRAND_CONFIG } from '@puravi/shared';

function StaticShell({ title, children }: { title: string; children: React.ReactNode }) {
  useEffect(() => {
    document.title = `${title} | ${BRAND_CONFIG.name}`;
  }, [title]);

  return (
    <article className="mx-auto max-w-3xl space-y-6 px-4 py-12 sm:px-6">
      <h1 className="font-display text-3xl font-bold uppercase tracking-tight text-acid">
        {title}
      </h1>
      <div className="space-y-4 text-sm leading-relaxed text-muted">{children}</div>
    </article>
  );
}

export function AboutPage() {
  return (
    <StaticShell title={`About ${BRAND_CONFIG.name}`}>
      <p>
        {BRAND_CONFIG.name} is an independent Indian streetwear label built around heavyweight 240 GSM
        combed cotton silhouettes and unfiltered graphic art.
      </p>
      <p>
        Every drop is produced in small batches with high-density puff and zero-crack screen prints
        engineered to outlast daily street rotation.
      </p>
    </StaticShell>
  );
}

export function ContactPage() {
  return (
    <StaticShell title="Contact Us">
      <p>
        Need help with sizing, orders, or wholesale? Reach our crew at{' '}
        <a href={`mailto:${BRAND_CONFIG.supportEmail}`} className="text-acid underline">
          {BRAND_CONFIG.supportEmail}
        </a>
        .
      </p>
      <p>Support hours: Monday – Saturday, 10:00 AM to 7:00 PM IST.</p>
    </StaticShell>
  );
}

export function ShippingReturnsPage() {
  return (
    <StaticShell title="Shipping & Returns">
      <p>
        Orders are dispatched within 24–48 hours across India. Free shipping applies on orders above
        ₹1,999; flat ₹99 shipping below that.
      </p>
      <p>
        7-day easy size exchange or return for unworn tees with original tags intact.
      </p>
    </StaticShell>
  );
}

export function PrivacyPolicyPage() {
  return (
    <StaticShell title="Privacy Policy (DPDP / GDPR)">
      <p>
        {BRAND_CONFIG.name} collects only the information needed to fulfill your orders, secure your
        account, and send drop updates you opt into.
      </p>
      <p>
        We never store raw card details. You can export your personal data or request account
        deletion anytime from your Account dashboard.
      </p>
    </StaticShell>
  );
}

export function TermsPage() {
  return (
    <StaticShell title="Terms of Service">
      <p>
        All prices are listed in INR. By placing an order on {BRAND_CONFIG.name}, you agree to our
        shipping, return, and fair-use policies.
      </p>
    </StaticShell>
  );
}

export function FaqPage() {
  return (
    <StaticShell title="Frequently Asked Questions">
      <div>
        <h2 className="font-display text-base font-bold text-ink">What is the fabric weight?</h2>
        <p>All oversized drops use 240 GSM 100% bio-washed combed cotton.</p>
      </div>
      <div>
        <h2 className="font-display text-base font-bold text-ink">Do I need an account to shop?</h2>
        <p>No — you can browse and add to your bag as a guest. Login is only required at checkout.</p>
      </div>
    </StaticShell>
  );
}
