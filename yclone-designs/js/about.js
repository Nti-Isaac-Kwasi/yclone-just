document.addEventListener('DOMContentLoaded', () => {
  const skillsSection = document.querySelector('.skills-section');
  const progressBars = document.querySelectorAll('.skill-level');

  if (!skillsSection || !progressBars.length) return;

  if (!('IntersectionObserver' in window)) {
    progressBars.forEach(bar => {
      bar.style.width = bar.getAttribute('data-width') || '0%';
    });
    return;
  }

  const skillsObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      progressBars.forEach(bar => {
        const targetWidth = bar.getAttribute('data-width') || '0%';
        setTimeout(() => {
          bar.style.width = targetWidth;
        }, 200);
      });
      skillsObserver.unobserve(entry.target);
    });
  }, { threshold: 0.25 });

  skillsObserver.observe(skillsSection);
});