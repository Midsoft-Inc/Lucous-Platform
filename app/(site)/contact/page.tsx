import type { Metadata } from "next";
import { Clock3, Mail, MapPin, Phone } from "lucide-react";
import { ContactForm } from "@/components/site/contact-form";
import { PageHero } from "@/components/site/page-hero";
import { Container } from "@/components/ui/misc";
import { getPublicSettings } from "@/lib/queries/public";

export const metadata: Metadata = { title: "Contact", description: "Get in touch with the Lucous team." };

export default async function ContactPage() {
  const settings = await getPublicSettings();
  const details = [
    { icon: Mail, label: "Email", value: settings?.contactEmail ?? "", href: `mailto:${settings?.contactEmail}` },
    { icon: Phone, label: "Phone", value: settings?.contactPhone ?? "", href: `tel:${settings?.contactPhone?.replace(/\s/g, "")}` },
    { icon: MapPin, label: "Address", value: settings?.address ?? "", href: null },
    { icon: Clock3, label: "Response time", value: "Within one working day", href: null },
  ].filter((d) => d.value);

  return (
    <>
      <PageHero
        eyebrow="Contact"
        title="We're here to help"
        description="Questions about a course, payments or your account? Send us a message and we'll reply within one working day."
        image={{ src: "/images/people/family-learning.webp", alt: "A family learning together at home" }}
      />
      <section className="section">
        <Container className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-14">
          <ul className="flex flex-col gap-3">
            {details.map((d) => (
              <li key={d.label} className="surface-card flex items-center gap-4 p-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                  <d.icon className="size-5" aria-hidden />
                </span>
                <span className="min-w-0">
                  <span className="block text-xs font-medium text-muted">{d.label}</span>
                  {d.href ? (
                    <a href={d.href} className="block truncate text-[15px] font-semibold hover:text-primary">
                      {d.value}
                    </a>
                  ) : (
                    <span className="block text-[15px] font-semibold">{d.value}</span>
                  )}
                </span>
              </li>
            ))}
          </ul>
          <div className="surface-card animate-pop-in p-6 shadow-lift sm:p-8">
            <h2 className="t-h3">Send us a message</h2>
            <p className="t-small mt-1">Fields marked * are required.</p>
            <div className="mt-6">
              <ContactForm />
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
