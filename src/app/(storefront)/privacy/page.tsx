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
          In the past twelve months, we have collected the following categories
          of personal information:
        </p>
        <ul>
          <li>
            <strong>Identifiers:</strong> name, email address, shipping address,
            IP address, and cookie identifiers, collected from you and
            automatically from your device.
          </li>
          <li>
            <strong>Commercial information:</strong> products purchased and
            order, return, and refund history.
          </li>
          <li>
            <strong>Internet activity:</strong> pages viewed, actions taken on
            the Site, browser and device type, and approximate location derived
            from your IP address.
          </li>
          <li>
            <strong>Account credentials:</strong> your email address and
            password. Passwords are stored only in hashed form.
          </li>
          <li>
            <strong>Communications:</strong> messages you send us by email or
            through our contact form.
          </li>
        </ul>
        <p>
          We do not ask about your religion. Because we sell devotional items,
          the pages you view and the products you buy may suggest an interest
          in a religious tradition. We do not use this information to draw
          conclusions about your beliefs.
        </p>
        <p>
          Payments are processed by Stripe, Inc. Card details are entered into
          fields provided by Stripe and are not received or stored by us. If you
          pay with a digital wallet, it provides us with the details needed to
          complete your order.
        </p>
      </>
    ),
  },
  {
    id: "how-we-use-it",
    title: "How we use it",
    content: (
      <p>
        We use personal information to process and deliver orders, including
        returns and refunds; to operate and secure accounts; to send messages
        about your account and orders; to respond to your inquiries; to prevent
        fraud and abuse; to comply with legal, tax, and accounting obligations;
        and, only if you accept advertising cookies, to measure the performance
        of our advertising. We do not send marketing emails unless you choose to receive them.
      </p>
    ),
  },
  {
    id: "who-we-share-it-with",
    title: "Who we share it with",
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
          We do not sell personal information for money. If you accept
          advertising cookies, the Google tag loads when you begin checkout or
          complete a purchase, so we can measure our advertising. It sends
          Google LLC the type of event, the order subtotal and currency, a
          transaction ID for purchases, the address and title of the checkout
          or order-status page, advertising cookie and ad-click identifiers,
          and standard browser and connection information, such as your IP
          address. We do not send Google the names of the products you view or
          buy, or the addresses of the product pages you view. We have turned
          off ad personalization in the Google tag. California law may treat
          this disclosure as &quot;sharing,&quot; so we give you the choices
          described below. We do not knowingly sell or share the personal
          information of consumers under sixteen.
        </p>
      </>
    ),
  },
  {
    id: "cookies",
    title: "Cookies",
    content: (
      <p>
        We use necessary cookies to keep you signed in, to keep your cart for up
        to thirty days, and to remember your privacy choices for up to twelve
        months. Stripe may set cookies during checkout to prevent fraud. If you
        accept advertising cookies, we load the Google tag when you begin
        checkout or complete a purchase. It uses advertising cookies to measure
        ad performance; see{" "}
        <a href="https://policies.google.com/technologies/partner-sites">
          how Google uses this information
        </a>
        . We do not use analytics cookies. The Site does not respond to Do Not
        Track signals but does honor Global Privacy Control.
      </p>
    ),
  },
  {
    id: "your-privacy-choices",
    title: "Your privacy choices",
    content: (
      <>
        <p>
          Advertising cookies are off unless you accept them. If you accept, you
          may change your mind and opt out of the sharing of your personal
          information at any time:
        </p>
        <ul>
          <li>
            <strong>On our site:</strong> select &quot;Your Privacy Choices&quot;
            at the bottom of any page, turn off Advertising, and save. We will
            then stop reporting your checkouts and purchases to Google.
            Advertising cookies already set may stay in your browser until they
            expire or you delete them. Your choice applies to the browser and
            device you use and lasts twelve months, after which we ask again.
          </li>
          <li>
            <strong>With Global Privacy Control:</strong> we process Global
            Privacy Control (GPC) signals in a frictionless manner. If your
            browser sends a GPC signal, we treat it as an opt-out request and do
            not load the Google tag, even if you accepted advertising cookies
            earlier. To turn on GPC, use a browser that supports
            it, such as Firefox, Brave, or DuckDuckGo, or a browser extension.
            See <a href="https://globalprivacycontrol.org">globalprivacycontrol.org</a>.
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
          we collect, use, and disclose; to request deletion or correction of
          it; to opt out of its sharing; and not to be discriminated against for
          exercising these rights. We extend these rights to residents of every
          U.S. state.
        </p>
        <p>
          To make a request, email <a href={SUPPORT_MAILTO}>{SUPPORT_EMAIL}</a>{" "}
          from the address on your account or order. We will verify your
          identity by matching your request with information we hold and will
          respond within 45 days, or within 90 days if we notify you that more
          time is needed. An authorized agent may submit a request with your
          signed permission. If we deny your request, you may appeal by replying
          to our response.
        </p>
        <p>
          We do not disclose personal information to third parties for their own
          direct marketing.
        </p>
      </>
    ),
  },
  {
    id: "how-long-we-keep-it",
    title: "How long we keep it",
    content: (
      <p>
        We keep account information while your account is open and order
        records for as long as needed for tax, accounting, and legal purposes.
        We use reasonable safeguards to protect personal information, but no
        method of transmission or storage is completely secure.
      </p>
    ),
  },
  {
    id: "children",
    title: "Children",
    content: (
      <p>
        The Site is not directed to children under thirteen, and we do not
        knowingly collect their personal information.
      </p>
    ),
  },
  {
    id: "changes",
    title: "Changes",
    content: (
      <p>
        We may update this Privacy Policy by posting a new version here and
        updating the date above.
      </p>
    ),
  },
  {
    id: "contact",
    title: "Contact",
    content: (
      <p>
        Questions about privacy? Email <a href={SUPPORT_MAILTO}>{SUPPORT_EMAIL}</a>.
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
