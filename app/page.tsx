"use client";

import Link from "next/link";
import Image from "next/image";

export default function Home() {
  return (
    <div className="bg-[#FAF9F5] text-[#1e1e1e] min-h-screen relative font-sans overflow-x-hidden selection:bg-[#5AD5EC]/20">

      {/* Pastel Background Glows */}
      <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-[radial-gradient(circle_at_70%_20%,rgba(184,87,246,0.15)_0%,rgba(250,87,205,0.12)_30%,rgba(90,213,236,0.1)_60%,transparent_100%)] pointer-events-none z-0"></div>
      <div className="absolute -bottom-20 -left-20 w-[600px] h-[600px] bg-[radial-gradient(circle_at_30%_70%,rgba(90,213,236,0.15)_0%,rgba(184,87,246,0.08)_40%,transparent_80%)] pointer-events-none z-0"></div>
      
      {/* Floating Glossy 3D Spheres */}
      {/* Large Sphere - Top Right */}
      <div className="absolute top-24 right-[-80px] w-64 h-64 rounded-full bg-gradient-to-br from-white/70 via-pink-200/30 to-purple-300/20 shadow-[inset_-15px_-15px_40px_rgba(250,87,205,0.1),10px_20px_40px_rgba(0,0,0,0.06)] backdrop-blur-[3px] pointer-events-none z-10 animate-float-1 hidden md:block">
        <div className="absolute top-[15%] left-[20%] w-12 h-6 bg-gradient-to-b from-white/80 to-transparent rounded-full rotate-[-30deg]"></div>
      </div>
      {/* Small Sphere - Bottom Left */}
      <div className="absolute bottom-16 left-[-40px] w-48 h-48 rounded-full bg-gradient-to-br from-white/60 via-cyan-100/30 to-blue-200/20 shadow-[inset_-10px_-10px_30px_rgba(90,213,236,0.1),10px_15px_30px_rgba(0,0,0,0.05)] backdrop-blur-[2px] pointer-events-none z-10 animate-float-2 hidden md:block">
        <div className="absolute top-[20%] left-[25%] w-8 h-4 bg-gradient-to-b from-white/70 to-transparent rounded-full rotate-[-20deg]"></div>
      </div>
      {/* Medium Sphere - Center */}
      <div className="absolute top-[45%] left-[20%] w-20 h-20 rounded-full bg-gradient-to-br from-white/50 via-purple-100/20 to-pink-200/10 shadow-[inset_-6px_-6px_15px_rgba(184,87,246,0.08),5px_8px_15px_rgba(0,0,0,0.04)] backdrop-blur-[1px] pointer-events-none z-10 animate-float-3 hidden lg:block">
        <div className="absolute top-[18%] left-[22%] w-5 h-2.5 bg-gradient-to-b from-white/60 to-transparent rounded-full rotate-[-25deg]"></div>
      </div>

      {/* NAVBAR */}
      <nav className="relative z-20 flex items-center justify-between px-6 md:px-12 lg:px-20 py-5">
        {/* Logo */}
        <Link href="/" className="flex flex-col items-start gap-0.5 group">
          <div className="flex items-center">
            <svg width="28" height="28" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M50 15 L85 35 L85 75 L50 95 L15 75 L15 35 Z" stroke="#0B2545" strokeWidth="8" fill="none" strokeLinejoin="round"/>
              <path d="M50 15 L50 55 L15 35" stroke="#0B2545" strokeWidth="8" fill="none" strokeLinejoin="round"/>
              <path d="M50 55 L85 35" stroke="#0B2545" strokeWidth="8" fill="none" strokeLinejoin="round"/>
              <path d="M50 55 L50 95" stroke="#0B2545" strokeWidth="8" fill="none" strokeLinejoin="round"/>
              <path d="M15 35 L50 15 L85 35 L50 55 Z" fill="#29B6F6"/>
              <path d="M15 35 L50 55 L50 95 L15 75 Z" fill="#1565C0"/>
            </svg>
            <span className="text-xl font-extrabold text-[#0B2545] tracking-tight ml-2" style={{ fontFamily: 'sans-serif' }}>qubitedge</span>
          </div>
        </Link>

        {/* Nav links + CTA */}
        <div className="flex items-center gap-4">
          <Link 
            href="/register" 
            className="bg-[#1a1a1a] text-white font-bold text-sm px-6 py-2.5 rounded-full hover:bg-zinc-800 transition-all hover:scale-105 active:scale-95 shadow-sm"
          >
            Get Started Free
          </Link>
        </div>
      </nav>

      {/* HERO SECTION */}
      <section className="relative z-10 px-6 md:px-12 lg:px-20 pt-8 pb-20">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 items-center gap-10 lg:gap-6">
          
          {/* Hero Left: Text */}
          <div className="lg:col-span-6 flex flex-col items-start">
            <h1 
              className="font-sans text-left leading-[1.08] mb-6 font-sans"
              style={{ fontSize: "clamp(2.5rem, 5vw, 4.25rem)" }}
            >
              <span className="font-normal text-zinc-500 block mb-1">Master Your</span>
              <span className="font-extrabold block">Interview. <span className="text-[#1a1a1a]">Secure Your</span></span>
              <span className="font-extrabold text-[#1a1a1a]">Dream Offer.</span>
            </h1>

            <p className="text-zinc-500 text-[16px] sm:text-[18px] leading-relaxed mb-8 max-w-lg font-sans">
              Practice Data Structures, System Design, and Behavioral interviews with our advanced AI & expert mentors.
            </p>

            <div className="flex items-center">
              <Link 
                href="/register" 
                className="bg-[#5AD5EC] text-white font-bold text-[16px] px-9 py-4 rounded-full shadow-[0_8px_25px_rgba(90,213,236,0.35)] hover:bg-[#4AC5DC] hover:shadow-[0_12px_30px_rgba(90,213,236,0.5)] transition-all hover:scale-105 active:scale-95 flex items-center justify-center gap-2 group"
              >
                Get Started Free
              </Link>
            </div>
          </div>

          {/* Hero Right Image Illustration */}
          <div className="lg:col-span-6 flex justify-center items-center relative z-10">
            <div className="w-full max-w-[560px] aspect-[1.18] relative">
              <Image 
                src="/hero-illustration.png" 
                alt="AI Interview Illustration"
                width={560}
                height={475}
                className="w-full h-full object-contain drop-shadow-[0_20px_50px_rgba(0,0,0,0.06)]"
                priority
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
