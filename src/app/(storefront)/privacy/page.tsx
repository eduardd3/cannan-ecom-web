import type { Metadata } from "next";
import Link from "next/link";

import PolicyTemplate from "@/app/components/policy/policy-template";
import type { PolicySection } from "@/app/components/policy/types";
import { SUPPORT_EMAIL, SUPPORT_MAILTO } from "@/lib/contact";

export const metadata: Metadata = {
  title: "Privacy | Cannan",
  description: "What information Cannan collects, why, and how to control it.",
  alternates: { canonical: "/privacy" },
};

const sections: PolicySection[] = [
  {
    id: "information-we-collect",
    title: "Information we collect",
    content: (
      <>
        <p>
          In the preceding twelve months, we have collected the following
          categories of personal information, directly from you and
          automatically from your device:
        </p>
        <ul>
          <li>
            <strong>Identifiers:</strong> name, email address, shipping address,
            IP address, and cookie identifiers.
          </li>
          <li>
            <strong>Commercial information:</strong> products purchased and
            order, return, and refund history.
          </li>
          <li>
            <strong>Internet activity:</strong> pages viewed, interactions with
            the Site, browser and device type, and approximate location derived
            from your IP address.
          </li>
          <li>
            <strong>Account credentials:</strong> email address and password.
            Passwords are stored only in hashed form.
          </li>
          <li>
            <strong>Communications:</strong> messages you send us by email or
            through our contact form.
          </li>
        </ul>
        <p>
          We do not use sensitive personal information to infer characteristics
          about you.
        </p>
        <p>
          Payments are processed by Stripe, Inc. We do not receive or store your
          card details. If you use a digital wallet, it provides the information
          needed to complete your order.
        </p>
      </>
    ),
  },
  {
    id: "how-we-use-it",
    title: "How we use information",
    content: (
      <>
        <p>We use personal information to:</p>
        <ul>
          <li>process and deliver orders, including returns and refunds;</li>
          <li>operate and secure accounts;</li>
          <li>communicate with you about your account, orders, and inquiries;</li>
          <li>prevent fraud and abuse;</li>
          <li>comply with legal, tax, and accounting obligations; and</li>
          <li>with your consent, measure the performance of our advertising.</li>
        </ul>
        <p>We send marketing emails only if you choose to receive them.</p>
      </>
    ),
  },
  {
    id: "who-we-share-it-with",
    title: "How we disclose information",
    content: (
      <>
        <p>
          We disclose personal information to service providers that act on our
          behalf: Stripe, for payments, fraud prevention, and sales tax;
          shipping carriers; and our hosting, database, storage, and email
          providers. We may also disclose information when required by law or
          in connection with a sale or reorganization of our business.
        </p>
        <p>
          We do not sell personal information for monetary consideration. With
          your consent, we disclose identifiers, limited order information, and
          internet activity related to checkout to Google LLC to measure the
          performance of our advertising. This does not include the products you
          view or purchase, and ad personalization is disabled. This disclosure
          may constitute &quot;sharing&quot; under California law, and you may
          opt out at any time as described below.
        </p>
        <p>
          We do not knowingly sell or share the personal information of
          consumers under sixteen, and we do not disclose personal information
          to third parties for their own direct marketing.
        </p>
      </>
    ),
  },
  {
    id: "cookies",
    title: "Cookies",
    content: (
      <p>
        We use necessary cookies to keep you signed in, to maintain your cart
        for up to thirty days, and to store your privacy choices for up to
        twelve months. Stripe may set cookies during checkout to prevent fraud.
        With your consent, we use Google advertising cookies to measure the
        performance of our advertising; see{" "}
        <a href="https://policies.google.com/technologies/partner-sites">
          how Google uses this information
        </a>
        . We do not use analytics cookies. The Site does not respond to Do Not
        Track signals but honors Global Privacy Control.
      </p>
    ),
  },
  {
    id: "your-privacy-choices",
    title: "Your privacy choices",
    content: (
      <>
        <p>
          We use advertising cookies only with your consent. You may withdraw
          your consent and opt out of the sharing of your personal information
          at any time:
        </p>
        <ul>
          <li>
            <strong>On the Site:</strong> select &quot;Your Privacy Choices&quot;
            at the bottom of any page, turn off Advertising, and save. Your
            choice applies to the browser and device you use for twelve months.
            Cookies already set may remain until they expire or you delete them.
          </li>
          <li>
            <strong>Global Privacy Control:</strong> we process Global Privacy
            Control (GPC) signals in a frictionless manner and treat them as a
            request to opt out, regardless of any earlier choice. GPC is
            available in browsers such as Firefox, Brave, and DuckDuckGo, and
            through browser extensions. See{" "}
            <a href="https://globalprivacycontrol.org">globalprivacycontrol.org</a>.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "your-rights",
    title: "Your rights",
    content: (
      <>
        <p>
          California residents have the right to know what personal information
          we collect, use, and disclose; to request its deletion or correction;
          to opt out of its sharing; and not to be discriminated against for
          exercising these rights. We extend these rights to residents of every
          U.S. state.
        </p>
        <p>
          To submit a request, email{" "}
          <a href={SUPPORT_MAILTO}>{SUPPORT_EMAIL}</a> from the address
          associated with your account or order. We will verify your identity
          against information we hold and respond within 45 days, or within 90
          days if we notify you that more time is needed. An authorized agent
          may submit a request with your signed permission. If we deny your
          request, you may appeal by replying to our response.
        </p>
      </>
    ),
  },
  {
    id: "how-long-we-keep-it",
    title: "Retention and security",
    content: (
      <p>
        We retain account information while your account is open and order
        records for as long as needed for tax, accounting, and legal purposes.
        We use reasonable safeguards to protect personal information, but no
        method of transmission or storage is completely secure.
      </p>
    ),
  },
  {
    id: "children",
    title: "Children's privacy",
    content: (
      <p>
        The Site is not directed to children under thirteen, and we do not
        knowingly collect their personal information.
      </p>
    ),
  },
  {
    id: "changes",
    title: "Changes to this policy",
    content: (
      <p>
        We may update this Privacy Policy by posting a revised version on this
        page and updating the date above.
      </p>
    ),
  },
  {
    id: "contact",
    title: "Contact us",
    content: (
      <p>
        For questions about this Privacy Policy, email{" "}
        <a href={SUPPORT_MAILTO}>{SUPPORT_EMAIL}</a>.
      </p>
    ),
  },
];

export default function Privacy() {
  return (
    <PolicyTemplate
      eyebrow="Legal"
      title="Privacy Policy"
      updated="December 30, 2026"
      lead={
        <p>
          This Privacy Policy describes how CANNAN LLC (&quot;Cannan,&quot;
          &quot;we,&quot; or &quot;us&quot;) collects, uses, and discloses
          personal information through www.shopcannan.com (the
          &quot;Site&quot;). It forms part of our{" "}
          <Link href="/terms">Terms of Service</Link>.
        </p>
      }
      sections={sections}
      crossLink={{
        label: "The terms for buying from us",
        linkText: "Terms of Service →",
        href: "/terms",
      }}
    />
  );
}
