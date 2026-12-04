import type { Metadata } from "next";
import { Mail, MapPin, Phone } from "lucide-react";
import { ContactForm } from "@/components/site/contact-form";
import { GlowBlobs } from "@/components/ui/glow-blobs";
import { Container, SectionHeading } from "@/components/ui/misc";
import { getSettings } from "@/models";

export const metadata: Metadata = { title: "Contact", description: "Get in touch with the Lucous team." };

export default async function ContactPage() {
  const settings = await getSettings();
  const details = [
    { icon: Mail, label: "Email", value: settings?.contactEmail ?? "", href: `mailto:${settings?.contactEmail}` },
    { icon: Phone, label: "Phone", value: settings?.contactPhone ?? "", href: `tel:${settings?.contactPhone?.replace(/\s/g, "")}` },
    { icon: MapPin, label: "Address", value: settings?.address ?? "", href: null },
  ].filter((d) => d.value);

  return (
    <section className="relative isolate -mt-[72px] overflow-hidden pt-[72px]">
      <GlowBlobs variant="subtle" />
      <Container className="grid gap-12 py-16 sm:py-20 lg:grid-cols-[1fr_1.2fr]">
        <div>
          <SectionHeading
            eyebrow="Contact"
            title="We're here to help"
            description="Questions about a course, payments or your account? Send us a message and we'll reply within one working day."
          />
          <ul className="mt-10 flex flex-col gap-4">
            {details.map((d) => (
              <li key={d.label} className="flex items-start gap-4">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary-soft text-primary">
                  <d.icon className="size-5" aria-hidden />
                </span>
                <span>
                  <span className="block text-sm text-muted">{d.label}</span>
                  {d.href ? (
                    <a href={d.href} className="font-medium hover:underline">{d.value}</a>
                  ) : (
                    <span className="font-medium">{d.value}</span>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-3xl border border-border bg-surface p-6 shadow-lift sm:p-8">
          <ContactForm />
        </div>
      </Container>
    </section>
  );
}
