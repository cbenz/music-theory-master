<script lang="ts">
	const pieces = [
		{ left: '6%', delay: '0ms', duration: '1400ms', color: '#0f766e', tilt: '-8deg' },
		{ left: '14%', delay: '120ms', duration: '1600ms', color: '#f59e0b', tilt: '10deg' },
		{ left: '22%', delay: '40ms', duration: '1350ms', color: '#2563eb', tilt: '-14deg' },
		{ left: '31%', delay: '220ms', duration: '1500ms', color: '#db2777', tilt: '8deg' },
		{ left: '41%', delay: '90ms', duration: '1650ms', color: '#16a34a', tilt: '-6deg' },
		{ left: '50%', delay: '180ms', duration: '1400ms', color: '#7c3aed', tilt: '12deg' },
		{ left: '59%', delay: '20ms', duration: '1550ms', color: '#ea580c', tilt: '-10deg' },
		{ left: '68%', delay: '260ms', duration: '1450ms', color: '#0891b2', tilt: '14deg' },
		{ left: '77%', delay: '100ms', duration: '1600ms', color: '#ca8a04', tilt: '-12deg' },
		{ left: '86%', delay: '200ms', duration: '1500ms', color: '#be185d', tilt: '6deg' },
		{ left: '94%', delay: '60ms', duration: '1380ms', color: '#4f46e5', tilt: '-9deg' }
	];
</script>

<div class="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
	{#each pieces as piece (piece.left)}
		<span
			class="confetti-piece absolute top-0 h-2.5 w-1.5 rounded-sm"
			style:left={piece.left}
			style:background-color={piece.color}
			style:animation-delay={piece.delay}
			style:animation-duration={piece.duration}
			style:--tilt={piece.tilt}
		></span>
	{/each}
</div>

<style>
	@keyframes confetti-fall {
		0% {
			opacity: 0;
			transform: translateY(-8px) rotate(0deg);
		}
		12% {
			opacity: 1;
		}
		100% {
			opacity: 0;
			transform: translateY(220px) rotate(240deg) translateX(var(--tilt));
		}
	}

	.confetti-piece {
		animation-name: confetti-fall;
		animation-timing-function: cubic-bezier(0.2, 0.7, 0.35, 1);
		animation-fill-mode: both;
	}

	@media (prefers-reduced-motion: reduce) {
		.confetti-piece {
			animation: none;
			opacity: 0;
		}
	}
</style>
