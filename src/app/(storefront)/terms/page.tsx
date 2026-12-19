import type { Metadata } from "next";
import Link from "next/link";

import PolicyTemplate from "@/app/components/policy/policy-template";
import type { PolicySection } from "@/app/components/policy/types";
import { SUPPORT_EMAIL, SUPPORT_MAILTO } from "@/lib/contact";

export const metadata: Metadata = {
  title: "Terms of Service | Cannan",
  description: "The terms that apply when you use www.shopcannan.com and buy from Cannan.",
  alternates: { canonical: "/terms" },
};

const sections: PolicySection[] = [
  {
    id: "orders-and-pricing",
    title: "Orders and pricing",
    content: (
      <ul>
        <li>Prices are in U.S. dollars. Applicable sales tax is calculated at checkout.</li>
        <li>
          An order is accepted once your payment is processed. We may refuse or
          cancel an order, and will fully refund any amount charged, if a product
          becomes unavailable, if we suspect fraud, or if a pricing or listing
          error was made.
        </li>
        <li>
          Payments are processed by Stripe, Inc. You represent that you are
          authorized to use the payment method you provide.
        </li>
        <li>
          We describe and photograph products as accurately as we can.
          Individual pieces may vary slightly in color, paint, finish, and
          detail, and listed dimensions are approximate.
        </li>
        <li>
          Orders placed through our Amazon or Walmart storefronts are governed
          by those marketplaces&apos; terms.
        </li>
      </ul>
    ),
  },
  {
    id: "shipping-returns-and-refunds",
    title: "Shipping, returns, and refunds",
    content: (
      <p>
        Our <Link href="/shipping">Shipping</Link> and{" "}
        <Link href="/returns">Returns &amp; Refunds</Link> policies are part of
        these Terms.
      </p>
    ),
  },
  {
    id: "your-account",
    title: "Your account",
    content: (
      <p>
        You must be at least eighteen years old, or have a parent&apos;s or
        guardian&apos;s consent, to create an account or place an order. You
        agree to provide accurate information and are responsible for keeping
        your password secure and for activity under your account. We may
        suspend or close accounts used for fraud, abuse, or violation of these
        Terms.
      </p>
    ),
  },
  {
    id: "privacy",
    title: "Privacy",
    content: (
      <p>
        Our <Link href="/privacy">Privacy Policy</Link> explains how we handle
        your information.
      </p>
    ),
  },
  {
    id: "site-content",
    title: "Site content",
    content: (
      <p>
        The Cannan name, logo, product photography, and all other Site content
        belong to CANNAN LLC. You may use the Site for personal, non-commercial
        purposes only and may not copy or reuse its content without our written
        permission. You may not use the Site for any unlawful or fraudulent
        purpose, use automated means to scrape or access it, or interfere with
        its operation or security.
      </p>
    ),
  },
  {
    id: "disclaimer-of-warranties",
    title: "Disclaimer of warranties",
    content: (
      <p>
        <strong>
          Except as stated in these Terms and our Shipping and Returns &amp;
          Refunds policies, the Site and products are provided &quot;as
          is,&quot; without warranties of any kind, express or implied, to the
          fullest extent permitted by law.
        </strong>
      </p>
    ),
  },
  {
    id: "limitation-of-liability",
    title: "Limitation of liability",
    content: (
      <p>
        <strong>
          To the fullest extent permitted by law, we are not liable for any
          indirect, incidental, or consequential damages, and our total
          liability for any claim related to a purchase is limited to the amount
          you paid for that purchase.
        </strong>{" "}
        Nothing in these Terms limits rights you have under consumer protection
        laws that cannot be waived.
      </p>
    ),
  },
  {
    id: "indemnification",
    title: "Indemnification",
    content: (
      <p>
        You agree to indemnify CANNAN LLC against claims and expenses, including
        reasonable attorneys&apos; fees, arising from your violation of these
        Terms or misuse of the Site.
      </p>
    ),
  },
  {
    id: "governing-law",
    title: "Governing law",
    content: <p>These Terms are governed by the laws of the State of California.</p>,
  },
  {
    id: "notice-to-california-consumers",
    title: "Notice to California consumers",
    content: (
      <p>
        Under California Civil Code § 1789.3, the provider of the Site is CANNAN
        LLC, 16172 Manzanita St, Hesperia, CA 92345, (760) 278-1901. California
        users may contact the Complaint Assistance Unit of the Division of
        Consumer Services of the California Department of Consumer Affairs at
        1625 North Market Blvd., Suite N 112, Sacramento, CA 95834, or (800)
        952-5210.
      </p>
    ),
  },
  {
    id: "general",
    title: "General",
    content: (
      <p>
        These Terms, together with our Privacy Policy and our Shipping and
        Returns &amp; Refunds policies, are the entire agreement between you and
        us. If any provision is found unenforceable, the rest remains in effect.
        Our failure to enforce a provision is not a waiver of it.
      </p>
    ),
  },
  {
    id: "changes",
    title: "Changes",
    content: (
      <p>
        We may update these Terms by posting a new version here. The version
        posted when you place an order applies to that order.
      </p>
    ),
  },
  {
    id: "contact",
    title: "Contact",
    content: (
      <p>
        Questions about these Terms? Email <a href={SUPPORT_MAILTO}>{SUPPORT_EMAIL}</a>.
      </p>
    ),
  },
];

export default function Terms() {
  return (
    <PolicyTemplate
      eyebrow="Legal"
      title="Terms of Service"
      updated="December 19, 2026"
      lead={
        <p>
          These Terms of Service (&quot;Terms&quot;) govern your use of
          www.shopcannan.com (the &quot;Site&quot;) and purchases from CANNAN LLC
          (&quot;Cannan,&quot; &quot;we,&quot; or &quot;us&quot;). By using the
          Site or placing an order, you agree to these Terms.
        </p>
      }
      sections={sections}
      crossLink={{
        label: "How we handle your information",
        linkText: "Privacy Policy →",
        href: "/privacy",
      }}
    />
  );
}
