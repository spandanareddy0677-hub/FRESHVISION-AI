import { useState } from 'react';
import {
  ArrowRight,
  Camera,
  ChevronDown,
  FileBarChart2,
  Menu,
  ScanSearch,
  X,
} from 'lucide-react';
import { FreshVisionLogo } from './FreshVisionLogo';

export type WorkspaceDestination =
  | 'dashboard'
  | 'inspect'
  | 'analytics'
  | 'model';

interface WelcomePageProps {
  exiting?: boolean;
  onExplore: (destination?: WorkspaceDestination) => void;
}

const HERO_IMAGE = '/src/assets/images/hero_fresh_produce_bg_1798003310837.jpg';
const LAB_IMAGE = '/src/assets/images/how_it_works_lab_1798003311824.jpg';

const FLOATING_PRODUCE = [
  {
    src: '/src/assets/images/sample_fresh_apple_1797952380697.jpg',
    label: 'Honeycrisp Apple',
    caption: 'Crisp surface inspection',
    animClass: 'fv-float-slow',
    posClass: 'right-4 top-6 w-48 xl:right-8 xl:w-52',
  },
  {
    src: '/src/assets/images/sample_fresh_broccoli_1797952382048.jpg',
    label: 'Broccoli Crown',
    caption: 'Floret freshness check',
    animClass: 'fv-float-delayed',
    posClass: 'left-4 bottom-8 w-44 xl:left-8 xl:w-48',
  },
];

const WORKFLOW_STEPS = [
  {
    num: '01',
    icon: Camera,
    title: 'Capture or Upload Produce',
    description:
      'Submit JPG, JPEG, or PNG photos or capture fruit and vegetables live from desktop or mobile cameras.',
  },
  {
    num: '02',
    icon: ScanSearch,
    title: 'AI Freshness Classification',
    description:
      'Automatic produce recognition classifies each item as Fresh or Rotten with calibrated confidence scores and EfficientNet-B0 integration.',
  },
  {
    num: '03',
    icon: FileBarChart2,
    title: 'Grad-CAM & Inspection Records',
    description:
      'Inspect side-by-side saliency heatmaps, retain records in SQLite, and download audit-ready PDF or CSV reports.',
  },
];

export function WelcomePage({ exiting = false, onExplore }: WelcomePageProps) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const scrollToHowItWorks = () => {
    setMobileNavOpen(false);
    document
      .getElementById('how-it-works')
      ?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div
      className={`min-h-screen bg-[#06140D] text-white transition-all duration-300 ease-out ${
        exiting ? 'pointer-events-none opacity-0' : 'fv-fade-in opacity-100'
      }`}
    >
      {/* Full-Screen Hero Section */}
      <section className="relative flex min-h-screen flex-col overflow-hidden">
        {/* Background produce photography */}
        <img
          src={HERO_IMAGE}
          alt="Fresh organic apples, tomatoes, broccoli, avocado, bananas, and basil arranged on dark green stone"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />

        {/* Measured directional gradient scrim for crisp WCAG AA contrast */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(100deg, rgba(4, 18, 11, 0.94) 0%, rgba(5, 24, 14, 0.84) 44%, rgba(6, 26, 15, 0.38) 78%, rgba(4, 16, 10, 0.48) 100%)',
          }}
          aria-hidden="true"
        />

        {/* Soft top & bottom edge vignettes */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#04100A]/80 to-transparent"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#06140D] to-transparent"
          aria-hidden="true"
        />

        {/* Smart single-line glass navigation bar */}
        <header className="relative z-20 border-b border-white/10 bg-[#05170E]/55 backdrop-blur-md">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-5 sm:px-8">
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FreshVisionLogo size="sm" />
              <span className="font-display text-base font-bold tracking-tight text-white">
                FreshVision AI
              </span>
            </button>

            <nav
              aria-label="Primary navigation"
              className="hidden md:flex items-center gap-7 text-sm font-medium text-emerald-50/80"
            >
              <button
                type="button"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="text-white transition-colors hover:text-emerald-300 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Home
              </button>
              <button
                type="button"
                onClick={() => onExplore('dashboard')}
                className="transition-colors hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                Dashboard
              </button>
              <button
                type="button"
                onClick={() => onExplore('inspect')}
                className="transition-colors hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                AI Detection
              </button>
              <button
                type="button"
                onClick={() => onExplore('analytics')}
                className="transition-colors hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                Analytics
              </button>
              <button
                type="button"
                onClick={() => onExplore('model')}
                className="transition-colors hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                About
              </button>
            </nav>

            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onExplore('dashboard')}
                className="fv-btn-gradient hidden sm:inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold text-white transition-transform duration-150 hover:-translate-y-0.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Explore FreshVision AI
              </button>
              <button
                type="button"
                aria-label={mobileNavOpen ? 'Close menu' : 'Open menu'}
                onClick={() => setMobileNavOpen((prev) => !prev)}
                className="rounded-lg p-2 text-white/90 hover:bg-white/10 md:hidden"
              >
                {mobileNavOpen ? (
                  <X className="h-5 w-5" />
                ) : (
                  <Menu className="h-5 w-5" />
                )}
              </button>
            </div>
          </div>

          {mobileNavOpen && (
            <div className="fv-glass-dark border-t border-white/10 px-5 py-4 md:hidden">
              <div className="flex flex-col gap-1 text-sm font-medium text-emerald-50">
                <button
                  type="button"
                  onClick={() => {
                    setMobileNavOpen(false);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="rounded-lg px-3 py-2 text-left hover:bg-white/10"
                >
                  Home
                </button>
                <button
                  type="button"
                  onClick={() => onExplore('dashboard')}
                  className="rounded-lg px-3 py-2 text-left hover:bg-white/10"
                >
                  Dashboard
                </button>
                <button
                  type="button"
                  onClick={() => onExplore('inspect')}
                  className="rounded-lg px-3 py-2 text-left hover:bg-white/10"
                >
                  AI Detection
                </button>
                <button
                  type="button"
                  onClick={() => onExplore('analytics')}
                  className="rounded-lg px-3 py-2 text-left hover:bg-white/10"
                >
                  Analytics
                </button>
                <button
                  type="button"
                  onClick={() => onExplore('model')}
                  className="rounded-lg px-3 py-2 text-left hover:bg-white/10"
                >
                  About
                </button>
                <button
                  type="button"
                  onClick={() => onExplore('dashboard')}
                  className="fv-btn-gradient mt-2 rounded-lg px-4 py-2.5 text-center text-xs font-semibold text-white"
                >
                  Explore FreshVision AI
                </button>
              </div>
            </div>
          )}
        </header>

        {/* Hero body */}
        <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 items-center px-5 py-16 sm:px-8 lg:py-20">
          <div className="grid w-full grid-cols-1 items-center gap-12 lg:grid-cols-12">
            {/* Left headline & actions */}
            <div className="max-w-2xl lg:col-span-7">
              <p className="fv-rise text-xs font-semibold tracking-[0.18em] text-emerald-300 uppercase">
                FreshVision AI · See Freshness. Trust Intelligence.
              </p>

              <h1
                className="fv-rise-d1 mt-5 font-display font-bold tracking-tight text-white"
                style={{
                  fontSize: 'clamp(2.5rem, 5.2vw, 4.25rem)',
                  lineHeight: 1.05,
                }}
              >
                The Future of Food Freshness Detection
              </h1>

              <p className="fv-rise-d2 mt-5 max-w-xl text-base leading-relaxed text-emerald-50/85 sm:text-lg">
                AI-powered intelligence for smarter freshness inspection.
              </p>

              <div className="fv-rise-d3 mt-9 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onExplore('dashboard')}
                  className="fv-btn-gradient group inline-flex items-center gap-2.5 rounded-xl px-7 py-3.5 text-sm font-semibold text-white transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Explore FreshVision AI</span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                </button>

                <button
                  type="button"
                  onClick={scrollToHowItWorks}
                  className="fv-glass-dark inline-flex items-center gap-2 rounded-xl px-6 py-3.5 text-sm font-medium text-white transition-colors duration-200 hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>How It Works</span>
                  <ChevronDown className="h-4 w-4 text-emerald-300" />
                </button>
              </div>
            </div>

            {/* Right floating produce visuals (desktop & tablet) */}
            <div className="relative hidden h-[380px] lg:col-span-5 lg:block">
              {FLOATING_PRODUCE.map((item) => (
                <div
                  key={item.label}
                  className={`fv-glass-dark absolute overflow-hidden rounded-2xl p-2 shadow-2xl ${item.posClass} ${item.animClass}`}
                >
                  <div className="aspect-[4/3] overflow-hidden rounded-xl bg-[#0D2116]">
                    <img
                      src={item.src}
                      alt={item.label}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="px-2 pt-2.5 pb-1">
                    <p className="text-xs font-semibold text-white">
                      {item.label}
                    </p>
                    <p className="text-[11px] text-emerald-200/75">
                      {item.caption}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* How It Works Section (light crisp contrast band) */}
      <section
        id="how-it-works"
        className="bg-[#F6F8F6] text-[#111C15] py-20 sm:py-24"
      >
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="grid grid-cols-1 items-stretch gap-12 lg:grid-cols-12">
            {/* Editorial Lab Visual */}
            <div className="lg:col-span-6">
              <div className="h-full overflow-hidden rounded-2xl border border-[#DCE4DE] bg-white shadow-sm">
                <img
                  src={LAB_IMAGE}
                  alt="Overhead optical computer vision inspection rig scanning fresh apples, broccoli, and tomatoes"
                  referrerPolicy="no-referrer"
                  className="h-full min-h-[280px] w-full object-cover"
                />
              </div>
            </div>

            {/* Numbered steps */}
            <div className="flex flex-col justify-center lg:col-span-6">
              <p className="text-xs font-semibold tracking-[0.14em] text-[#166534] uppercase">
                How It Works
              </p>
              <h2 className="mt-2.5 font-display text-3xl font-bold tracking-tight text-[#111C15] sm:text-4xl">
                Automated quality control from image to insight
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#52635A]">
                Built for supermarkets, agricultural supply chains, cold storage
                teams, and food quality labs that need consistent, explainable
                produce grading.
              </p>

              <div className="mt-8 divide-y divide-[#DCE4DE]">
                {WORKFLOW_STEPS.map((step) => {
                  const Icon = step.icon;
                  return (
                    <div key={step.num} className="flex gap-4 py-5 first:pt-0">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF3EC] text-[#166534]">
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="space-y-1">
                        <h3 className="font-display text-base font-semibold text-[#111C15]">
                          {step.num}. {step.title}
                        </h3>
                        <p className="text-sm leading-relaxed text-[#52635A]">
                          {step.description}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-6">
                <button
                  type="button"
                  onClick={() => onExplore('inspect')}
                  className="fv-btn-gradient group inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold text-white transition-transform duration-200 hover:-translate-y-0.5 cursor-pointer"
                >
                  <span>Start AI Detection</span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="border-t border-[#DCE4DE] bg-white py-6 text-[#52635A]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 text-xs sm:px-8">
          <div className="flex items-center gap-2">
            <FreshVisionLogo size="sm" />
            <span className="font-display font-semibold text-[#111C15]">
              FreshVision AI
            </span>
          </div>
          <span>See Freshness. Trust Intelligence.</span>
        </div>
      </footer>
    </div>
  );
}
