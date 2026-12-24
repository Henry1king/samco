import Link from "next/link";

const services = [
	{
		title: "Savings & Shares",
		description:
			"Build disciplined savings and participate in the cooperative's shared growth.",
		icon: "chart",
	},
	{
		title: "Solar Solutions",
		description:
			"Explore affordable solar products and structured cooperative contribution plans.",
		icon: "sun",
	},
	{
		title: "Member Loans",
		description:
			"Access transparent loan opportunities designed for productive member needs.",
		icon: "wallet",
	},
];

function Icon({ name }: { name: string }) {
	if (name === "sun") {
		return (
			<svg
				viewBox="0 0 24 24"
				fill="none"
				aria-hidden="true"
				className="h-6 w-6"
			>
				<circle
					cx="12"
					cy="12"
					r="3.5"
					stroke="currentColor"
					strokeWidth="1.8"
				/>
				<path
					d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1"
					stroke="currentColor"
					strokeWidth="1.8"
					strokeLinecap="round"
				/>
			</svg>
		);
	}
	if (name === "wallet") {
		return (
			<svg
				viewBox="0 0 24 24"
				fill="none"
				aria-hidden="true"
				className="h-6 w-6"
			>
				<path
					d="M3.5 7.5h15a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-15a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2h12"
					stroke="currentColor"
					strokeWidth="1.8"
					strokeLinecap="round"
					strokeLinejoin="round"
				/>
				<path
					d="M16 12h4.5v4H16a2 2 0 1 1 0-4Z"
					stroke="currentColor"
					strokeWidth="1.8"
					strokeLinejoin="round"
				/>
			</svg>
		);
	}
	return (
		<svg
			viewBox="0 0 24 24"
			fill="none"
			aria-hidden="true"
			className="h-6 w-6"
		>
			<path
				d="M4 20V10M10 20V4M16 20v-7M22 20H2"
				stroke="currentColor"
				strokeWidth="1.8"
				strokeLinecap="round"
				strokeLinejoin="round"
			/>
		</svg>
	);
}

export default function Home() {
	return (
		<div className="min-h-screen overflow-hidden bg-[#f7faf8] text-[#163129]">
			<header className="fixed inset-x-0 top-0 z-50 border-b border-white/10 bg-[#103f2f]/95 text-white backdrop-blur-md">
				<div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 sm:px-8 lg:px-10">
					<Link
						href="/"
						aria-label="SAMCOS home"
						className="flex items-center gap-3"
					>
						<span className="grid h-11 w-11 place-items-center rounded-full border border-[#e7ad43]/50 bg-[#e7ad43] text-[#103f2f] shadow-lg shadow-black/10">
							<svg viewBox="0 0 40 40" className="h-8 w-8" aria-hidden="true">
								<circle
									cx="20"
									cy="20"
									r="13"
									fill="none"
									stroke="currentColor"
									strokeWidth="2"
								/>
								<path
									d="M20 7v26M7 20h26M11 11l18 18M29 11L11 29"
									stroke="currentColor"
									strokeWidth="1.2"
								/>
							</svg>
						</span>
						<span>
							<span className="block text-lg font-bold leading-none tracking-[0.12em]">
								SAMCOS
							</span>
							<span className="mt-1 hidden text-[9px] font-medium uppercase tracking-[0.18em] text-white/70 sm:block">
								Solar Access Cooperative
							</span>
						</span>
					</Link>

					<nav
						aria-label="Primary navigation"
						className="hidden items-center gap-8 text-sm font-semibold lg:flex"
					>
						<a
							href="#about"
							className="transition hover:text-[#f2c76c]"
						>
							About us
						</a>
						<a
							href="#services"
							className="transition hover:text-[#f2c76c]"
						>
							Our services
						</a>
						<a
							href="#how-it-works"
							className="transition hover:text-[#f2c76c]"
						>
							How it works
						</a>
						<Link
							href="/login"
							className="transition hover:text-[#f2c76c]"
						>
							Member login
						</Link>
						<Link
							href="/staff/login"
							className="transition hover:text-[#f2c76c]"
						>
							Staff login
						</Link>
					</nav>

					<Link
						href="/register"
						className="rounded-full bg-[#e7ad43] px-4 py-2.5 text-sm font-bold text-[#103f2f] shadow-lg shadow-black/10 transition hover:-translate-y-0.5 hover:bg-[#f1c76f] sm:px-5"
					>
						Become a member
					</Link>
				</div>
			</header>

			<main>
				<section className="relative isolate min-h-[680px] overflow-hidden bg-[#103f2f] pt-20 text-white lg:min-h-[730px]">
					<div className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 py-16 sm:px-8 lg:grid-cols-[1.08fr_0.92fr] lg:px-10 lg:py-24">
						<div className="max-w-2xl">
							<div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-bold uppercase tracking-[0.16em] text-[#f5d58d]">
								<span className="h-2 w-2 rounded-full bg-[#e7ad43]" />
								Building prosperity together
							</div>
							<h1 className="text-4xl font-bold leading-[1.05] tracking-tight sm:text-6xl lg:text-[72px]">
								Access energy.
								<br />
								<span className="text-[#e7ad43]">Build wealth.</span>
								<br />
								Grow together.
							</h1>
							<p className="mt-7 max-w-xl text-base leading-7 text-white/75 sm:text-lg sm:leading-8">
								Join a cooperative society created to empower members
								through sustainable energy, responsible savings and shared
								economic opportunities.
							</p>
							<div className="mt-9 flex flex-col gap-3 sm:flex-row">
								<Link
									href="/register"
									className="inline-flex h-14 items-center justify-center rounded-full bg-[#e7ad43] px-7 text-sm font-bold text-[#103f2f] shadow-xl shadow-black/10 transition hover:-translate-y-1 hover:bg-[#f1c76f]"
								>
									Apply for membership
									<svg
										viewBox="0 0 24 24"
										className="ml-2 h-4 w-4"
										fill="none"
										aria-hidden="true"
									>
										<path
											d="M5 12h14M13 6l6 6-6 6"
											stroke="currentColor"
											strokeWidth="2"
											strokeLinecap="round"
											strokeLinejoin="round"
										/>
									</svg>
								</Link>
								<a
									href="#services"
									className="inline-flex h-14 items-center justify-center rounded-full border border-white/25 px-7 text-sm font-bold transition hover:border-white/50 hover:bg-white/10"
								>
									Explore services
								</a>
							</div>
						</div>

						<div className="relative mx-auto w-full max-w-[520px] pb-16 sm:pb-12 lg:mx-0 lg:ml-auto lg:pb-0">
							<div className="relative aspect-[4/4.35] overflow-hidden rounded-[28px] border border-white/15 bg-[#092b20] shadow-[0_28px_70px_rgba(4,28,20,0.38)] sm:aspect-[4/3.6] lg:aspect-[5/5.25]">
								<img
									src="https://images.unsplash.com/photo-1509391366360-2e959784a276?auto=format&fit=crop&w=1200&q=88"
									alt="Modern solar panels installed across a clean energy site"
									className="h-full w-full object-cover object-center"
									loading="eager"
								/>
								<div className="absolute inset-0 bg-gradient-to-t from-[#08291f]/75 via-[#08291f]/5 to-transparent" />

								<div className="absolute left-4 top-4 max-w-[230px] rounded-2xl border border-white/20 bg-[#103f2f]/95 p-4 shadow-2xl backdrop-blur-md sm:left-6 sm:top-6 sm:p-5">
									<p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#f2c76c]">
										Clean energy
									</p>
									<p className="mt-2 text-base font-bold leading-5 text-white sm:text-lg">
										A brighter future,
										<br />built together.
									</p>
								</div>

								<div className="absolute bottom-4 right-4 max-w-[210px] rounded-2xl border border-[#e7ad43]/35 bg-white p-4 shadow-2xl sm:bottom-6 sm:right-6 sm:max-w-[240px] sm:p-5">
									<p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#16704d]">
										Our mission
									</p>
									<p className="mt-2 text-sm font-bold leading-5 text-[#163129] sm:text-base">
										Powering communities.
										<br />Building prosperity.
									</p>
								</div>
							</div>
						</div>
					</div>
				</section>

				<section id="about" className="border-b border-[#dfe8e2] bg-white">
					<div className="mx-auto grid max-w-7xl grid-cols-2 divide-x divide-[#dfe8e2] px-5 sm:px-8 lg:grid-cols-4 lg:px-10">
						{[
							["Member-led", "Democratic governance"],
							["Secure", "Protected accounts"],
							["Sustainable", "Clean energy focus"],
							["Transparent", "Clear member records"],
						].map(([title, text]) => (
							<div
								key={title}
								className="px-4 py-7 text-center first:pl-0 sm:px-7"
							>
								<p className="font-bold text-[#16704d]">{title}</p>
								<p className="mt-1 text-sm text-[#718078]">{text}</p>
							</div>
						))}
					</div>
				</section>

				<section
					id="services"
					className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:px-10 lg:py-28"
				>
					<div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
						<div>
							<p className="text-sm font-bold uppercase tracking-[0.18em] text-[#16704d]">
								What we offer
							</p>
							<h2 className="mt-3 max-w-xl text-3xl font-bold tracking-tight text-[#163129] sm:text-4xl">
								Services built around member progress
							</h2>
						</div>
						<p className="max-w-md text-sm leading-7 text-[#718078] sm:text-base">
							Cooperative services designed to help you save, participate and make
							sustainable investments with confidence.
						</p>
					</div>

					<div className="mt-10 grid gap-5 md:grid-cols-3">
						{services.map((service, index) => (
							<article
								key={service.title}
								className="group relative overflow-hidden rounded-[24px] border border-[#dde7e1] bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:border-[#b7cdbf] hover:shadow-xl hover:shadow-[#163129]/5"
							>
								<span className="absolute right-5 top-4 text-6xl font-bold text-[#edf3ef]">
									0{index + 1}
								</span>
								<div className="relative grid h-12 w-12 place-items-center rounded-2xl bg-[#eaf4ef] text-[#16704d]">
									<Icon name={service.icon} />
								</div>
								<h3 className="relative mt-8 text-xl font-bold">
									{service.title}
								</h3>
								<p className="relative mt-3 leading-7 text-[#718078]">
									{service.description}
								</p>
								<a
									href="#how-it-works"
									className="relative mt-6 inline-flex items-center text-sm font-bold text-[#16704d]"
								>
									Learn more
									<span className="ml-2 transition group-hover:translate-x-1">
										→
									</span>
								</a>
							</article>
						))}
					</div>
				</section>

				<section
					id="how-it-works"
					className="mx-auto max-w-7xl px-5 pb-20 sm:px-8 lg:px-10 lg:pb-28"
				>
					<div className="overflow-hidden rounded-[32px] bg-[#edf5f0]">
						<div className="grid lg:grid-cols-[0.9fr_1.1fr]">
							<div className="p-7 sm:p-10 lg:p-12">
								<p className="text-sm font-bold uppercase tracking-[0.18em] text-[#16704d]">
									Membership journey
								</p>
								<h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
									How to become a member
								</h2>
								<p className="mt-4 max-w-lg leading-7 text-[#718078]">
									Complete a simple application, verify your phone and await the
									cooperative's review and approval.
								</p>
							</div>
							<div className="grid gap-px bg-[#dce7e0] sm:grid-cols-3">
								{[
									["01", "Apply", "Submit your personal information."],
									["02", "Verify", "Confirm your phone number by OTP."],
									["03", "Join", "Receive approval and your membership number."],
								].map(([number, title, text]) => (
									<div key={number} className="bg-white p-7 lg:min-h-64">
										<span className="text-sm font-bold text-[#d19a39]">
											{number}
										</span>
										<h3 className="mt-8 text-xl font-bold">{title}</h3>
										<p className="mt-3 text-sm leading-6 text-[#718078]">
											{text}
										</p>
									</div>
								))}
							</div>
						</div>
					</div>
				</section>

				<section className="bg-[#103f2f] text-white">
					<div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-5 py-12 sm:px-8 md:flex-row md:items-center lg:px-10">
						<div>
							<p className="text-sm font-bold uppercase tracking-[0.16em] text-[#f2c76c]">
								Take the next step
							</p>
							<h2 className="mt-2 text-2xl font-bold sm:text-3xl">
								Ready to grow with the cooperative?
							</h2>
						</div>
						<div className="flex flex-col gap-3 sm:flex-row sm:items-center">
							<Link
								href="/staff/login"
								className="inline-flex h-12 items-center justify-center rounded-full border border-white/25 px-6 text-sm font-bold text-white transition hover:border-white/50 hover:bg-white/10"
							>
								Staff login
							</Link>
							<Link
								href="/register"
								className="inline-flex h-14 items-center justify-center rounded-full bg-[#e7ad43] px-7 text-sm font-bold text-[#103f2f] transition hover:-translate-y-1 hover:bg-[#f1c76f]"
							>
								Start your application
							</Link>
						</div>
					</div>
				</section>
			</main>

			<footer className="border-t border-white/10 bg-[#0b3325] text-white">
				<div className="mx-auto flex max-w-7xl flex-col gap-5 px-5 py-8 sm:px-8 md:flex-row md:items-center md:justify-between lg:px-10">
					<div>
						<p className="font-bold tracking-[0.12em]">SAMCOS</p>
						<p className="mt-1 text-sm text-white/55">
							Together for sustainable energy and shared prosperity.
						</p>
					</div>
					<p className="text-sm text-white/45">
						© Solar Access Multipurpose Cooperative Society Ltd.
					</p>
				</div>
			</footer>
		</div>
	);
}
