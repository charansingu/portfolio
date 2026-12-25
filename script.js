(function () {
  'use strict';
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(pointer: fine)').matches;

  document.getElementById('year').textContent = new Date().getFullYear();

  /* Mobile menu */
  var burger = document.getElementById('burger');
  var menu = document.getElementById('mobileMenu');
  burger.addEventListener('click', function () {
    var open = menu.classList.toggle('open');
    burger.setAttribute('aria-expanded', open);
  });
  menu.querySelectorAll('a').forEach(function (a) {
    a.addEventListener('click', function () { menu.classList.remove('open'); });
  });

  /* Scroll progress */
  var bar = document.getElementById('progressBar');
  function onScroll() {
    var h = document.documentElement;
    var max = h.scrollHeight - h.clientHeight;
    bar.style.width = (max > 0 ? (h.scrollTop / max) * 100 : 0) + '%';
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* Cursor glow */
  if (finePointer && !reduced) {
    var glow = document.querySelector('.cursor-glow');
    window.addEventListener('pointermove', function (e) {
      glow.style.left = e.clientX + 'px';
      glow.style.top = e.clientY + 'px';
    }, { passive: true });
  }

  /* Reveal animations: GSAP if present, else IntersectionObserver */
  var reveals = document.querySelectorAll('.reveal');
  if (!reduced && window.gsap && window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    reveals.forEach(function (el) {
      gsap.to(el, {
        opacity: 1, y: 0, duration: 0.9, ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 88%' }
      });
    });
    gsap.utils.toArray('.parallax').forEach(function (img) {
      gsap.fromTo(img, { yPercent: -7 }, {
        yPercent: 0, ease: 'none',
        scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true }
      });
    });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.12 });
    reveals.forEach(function (el) { io.observe(el); });
  }

  /* Animated counters */
  var counters = document.querySelectorAll('[data-count]');
  var cio = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      cio.unobserve(en.target);
      var target = parseInt(en.target.getAttribute('data-count'), 10);
      var suffix = en.target.getAttribute('data-suffix') || '';
      if (reduced) { en.target.textContent = target + suffix; return; }
      var start = null;
      function step(ts) {
        if (!start) start = ts;
        var p = Math.min((ts - start) / 1400, 1);
        en.target.textContent = Math.round(target * (1 - Math.pow(1 - p, 3))) + suffix;
        if (p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    });
  }, { threshold: 0.5 });
  counters.forEach(function (el) { cio.observe(el); });

  /* 3D tilt cards */
  if (finePointer && !reduced) {
    document.querySelectorAll('.tilt').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5;
        var y = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform = 'perspective(1100px) rotateY(' + (x * 7) + 'deg) rotateX(' + (-y * 7) + 'deg)';
      });
      el.addEventListener('pointerleave', function () { el.style.transform = ''; });
    });
    /* Magnetic buttons */
    document.querySelectorAll('.magnetic').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        el.style.transform = 'translate(' + ((e.clientX - r.left - r.width / 2) * 0.18) + 'px,' + ((e.clientY - r.top - r.height / 2) * 0.28) + 'px)';
      });
      el.addEventListener('pointerleave', function () { el.style.transform = ''; });
    });
  }

  /* Three.js hero: particle wave + wireframe core */
  var canvas = document.getElementById('webgl');
  if (!window.THREE || reduced || !canvas) return;
  try {
    var renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.8));
    var scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x06060b, 0.055);
    var camera = new THREE.PerspectiveCamera(58, 1, 0.1, 100);
    camera.position.set(0, 2.4, 11);

    /* Particle field */
    var COUNT = window.innerWidth < 700 ? 900 : 2200;
    var pos = new Float32Array(COUNT * 3);
    var col = new Float32Array(COUNT * 3);
    var palette = [new THREE.Color(0xc8f169), new THREE.Color(0x7c6cff), new THREE.Color(0x4dd8ff), new THREE.Color(0xf2f2ea)];
    for (var i = 0; i < COUNT; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 26;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 13;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 12 - 2;
      var c = palette[Math.floor(Math.random() * palette.length)];
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    var points = new THREE.Points(geo, new THREE.PointsMaterial({
      size: 0.055, vertexColors: true, transparent: true, opacity: 0.85,
      blending: THREE.AdditiveBlending, depthWrite: false
    }));
    scene.add(points);

    /* Wireframe icosahedron core */
    var core = new THREE.Mesh(
      new THREE.IcosahedronGeometry(2.5, 1),
      new THREE.MeshBasicMaterial({ color: 0x7c6cff, wireframe: true, transparent: true, opacity: 0.32 })
    );
    core.position.set(4.6, 0.7, -1.5);
    scene.add(core);
    var coreInner = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.45, 0),
      new THREE.MeshBasicMaterial({ color: 0xc8f169, wireframe: true, transparent: true, opacity: 0.4 })
    );
    coreInner.position.copy(core.position);
    scene.add(coreInner);

    var mouseX = 0, mouseY = 0, tx = 0, ty = 0;
    window.addEventListener('pointermove', function (e) {
      mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
      mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
    }, { passive: true });

    function resize() {
      var w = canvas.clientWidth, h = canvas.clientHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      core.position.x = w < 760 ? 2.4 : 4.6;
    }
    window.addEventListener('resize', resize);
    resize();

    var clock = new THREE.Clock();
    var running = true;
    document.addEventListener('visibilitychange', function () { running = !document.hidden; });
    (function animate() {
      requestAnimationFrame(animate);
      if (!running) return;
      var t = clock.getElapsedTime();
      tx += (mouseX - tx) * 0.04;
      ty += (mouseY - ty) * 0.04;
      var p = geo.attributes.position.array;
      for (var j = 0; j < COUNT; j++) {
        p[j * 3 + 1] += Math.sin(t * 0.7 + p[j * 3] * 0.55 + p[j * 3 + 2]) * 0.0016;
      }
      geo.attributes.position.needsUpdate = true;
      points.rotation.y = t * 0.022 + tx * 0.12;
      core.rotation.x = t * 0.14; core.rotation.y = t * 0.19;
      coreInner.rotation.x = -t * 0.22; coreInner.rotation.y = -t * 0.16;
      core.position.y = 0.7 + Math.sin(t * 0.8) * 0.28;
      coreInner.position.y = core.position.y;
      camera.position.x = tx * 1.1;
      camera.position.y = 2.4 - ty * 0.8;
      camera.lookAt(0, 0.4, 0);
      renderer.render(scene, camera);
    })();
  } catch (err) {
    /* CSS gradient fallback remains visible */
    canvas.style.display = 'none';
  }
})();
