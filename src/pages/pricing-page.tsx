import { ArrowRight, ArrowUpRight, Check } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { HomeFooter } from '@/components/home/home-footer'
import { HomeHeader } from '@/components/home/home-header'
import { Button } from '@/components/ui/button'
import { DEVELOPERS_URL } from '@/lib/config'
import { cn } from '@/lib/utils'

interface Plan {
  id: string
  name: string
  priceMinor: number
  currency: string
  requestLimit: number | null
  domainLimit: number
  watermark: boolean
  prioritySupport: boolean
  blurb: string
  highlight: boolean
}

/** Shown until the dashboard's plans arrive, or if they don't: keep it in step with developers' plans table. */
const FALLBACK_PLANS: Plan[] = [
  { id: 'free', name: 'Free', priceMinor: 0, currency: 'EUR', requestLimit: 2000, domainLimit: 1, watermark: true, prioritySupport: false, blurb: 'Try the embed on your site.', highlight: false },
  { id: 'pro', name: 'Pro', priceMinor: 2900, currency: 'EUR', requestLimit: 50000, domainLimit: 3, watermark: true, prioritySupport: true, blurb: 'For a live site with steady traffic.', highlight: true },
  { id: 'white_label', name: 'White Label', priceMinor: 14900, currency: 'EUR', requestLimit: null, domainLimit: 10, watermark: false, prioritySupport: true, blurb: 'Unlimited, without our mark.', highlight: false },
]

const featuresOf = (p: Plan): string[] => [
  p.requestLimit === null ? 'Unlimited requests (fair use)' : `${p.requestLimit.toLocaleString('en-US')} requests / month`,
  p.domainLimit === 1 ? '1 domain' : `${p.domainLimit} domains`,
  p.watermark ? 'Watermark' : 'No watermark on verified domains',
  p.prioritySupport ? 'Priority support' : 'Community support',
]

const priceOf = (p: Plan): string =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: p.currency, maximumFractionDigits: p.priceMinor % 100 ? 2 : 0 }).format(p.priceMinor / 100)

function usePlans(): Plan[] {
  const [plans, setPlans] = useState(FALLBACK_PLANS)
  useEffect(() => {
    let live = true
    fetch(`${DEVELOPERS_URL}/api/3dviewer/plans`)
      .then((r) => (r.ok ? (r.json() as Promise<{ plans: Plan[] }>) : null))
      .then((data) => { if (live && data?.plans.length) setPlans(data.plans) })
      .catch(() => {})
    return () => { live = false }
  }, [])
  return plans
}

const FAQ = [
  { q: 'What counts as a request?', a: 'One load of the embed with your key on an authorized site. The models, textures and maps the viewer then loads don’t count; a reload counts again.' },
  { q: 'What happens when I run out?', a: 'The embed stops loading until the 1st of next month (UTC), or until you upgrade. Nothing is charged automatically.' },
  { q: 'How do I pay?', a: 'Sign up for free, then ask for Pro or White Label from the Subscription page of the dashboard. We activate it once the payment is confirmed; there’s no automatic renewal.' },
  { q: 'Does localhost count?', a: 'Keys always work on localhost for development, and the watermark is off there.' },
]

export function PricingPage() {
  const plans = usePlans()
  return (
    <div className="home-page min-h-dvh">
      <HomeHeader />
      <main className="mx-auto max-w-7xl px-4 pt-32 pb-20 sm:px-6 lg:pt-40">
        <div className="max-w-2xl">
          <span className="text-[13px] tracking-wide text-muted-foreground">Pricing</span>
          <h1 className="mt-4 text-[34px] font-medium leading-[1.15] tracking-tight lg:text-[52px]">The 3D viewer on your site</h1>
          <p className="mt-5 text-[18px] leading-[1.55] text-muted-foreground lg:text-[21px]">
            Start free with one domain. Upgrade when your traffic grows, or remove the watermark with White Label.
          </p>
        </div>

        <div className="mt-12 grid gap-4 lg:mt-16 lg:grid-cols-3">
          {plans.map((plan) => (
            <section
              key={plan.id}
              className={cn('flex flex-col rounded-3xl border p-7', plan.highlight ? 'border-foreground/25 bg-ink/3' : 'border-border')}
            >
              <div className="flex items-center justify-between">
                <h2 className="text-[17px] font-medium">{plan.name}</h2>
                {plan.highlight && <span className="rounded-full bg-foreground px-2.5 py-0.5 text-[11.5px] font-medium text-background">Popular</span>}
              </div>
              <p className="mt-1 text-[14px] text-muted-foreground">{plan.blurb}</p>
              <p className="mt-6 flex items-baseline gap-1.5">
                <span className="text-[44px] font-medium leading-none tracking-tight">{priceOf(plan)}</span>
                <span className="text-[14px] text-muted-foreground">/ month</span>
              </p>
              <ul className="mt-7 grid gap-3 text-[14px]">
                {featuresOf(plan).map((f) => (
                  <li key={f} className="flex gap-2.5"><Check className="mt-0.5 size-4 shrink-0 text-muted-foreground" /> {f}</li>
                ))}
              </ul>
              <Button
                size="lg"
                variant={plan.highlight ? 'default' : 'outline'}
                className="mt-8 w-full text-[13px]"
                render={<a href={DEVELOPERS_URL} />}
              >
                {plan.priceMinor === 0 ? 'Get a free key' : 'Go to the dashboard'} <ArrowRight />
              </Button>
            </section>
          ))}
        </div>

        <p className="mt-6 text-[13px] text-muted-foreground">
          Prices in euros. Need more requests or a custom deal? Write to support@chainskins.net. See how the embed works in the{' '}
          <Link to="/api" className="text-foreground underline underline-offset-4">Embed API docs</Link>.
        </p>

        <div className="mt-20 grid gap-10 border-t border-border pt-14 lg:grid-cols-[1fr_2fr] lg:gap-16">
          <h2 className="text-[28px] font-medium leading-[1.2] tracking-tight">Questions</h2>
          <dl className="grid gap-8">
            {FAQ.map(({ q, a }) => (
              <div key={q}>
                <dt className="text-[16px] font-medium">{q}</dt>
                <dd className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{a}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="mt-20 flex flex-col items-start gap-5 rounded-3xl border border-border p-8 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-[22px] font-medium tracking-tight">Ready to embed it?</h2>
            <p className="mt-1 text-[15px] text-muted-foreground">Sign in with Google, add your domain and copy the iframe.</p>
          </div>
          <Button size="lg" className="text-[13px]" render={<a href={DEVELOPERS_URL} />}>
            Open the dashboard <ArrowUpRight />
          </Button>
        </div>
      </main>
      <div className="border-t border-border">
        <div className="mx-auto max-w-7xl px-4 pb-2 pt-12 sm:px-6">
          <HomeFooter />
        </div>
      </div>
    </div>
  )
}
