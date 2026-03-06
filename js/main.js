// Esperamos a que todo el documento HTML se haya cargado
document.addEventListener('DOMContentLoaded', () => {
    const body = document.body;
    requestAnimationFrame(() => {
        body.classList.add('page-loaded');
        body.classList.remove('preload');
    });
    
    // ============== MENÚ HAMBURGUESA ==============
    // Seleccionamos los elementos que vamos a usar
    const mobileMenu = document.getElementById('mobile-menu');
    const navLinks = document.querySelector('.nav-links');
    
    // Verificar que los elementos existan antes de agregar listeners
    if (!mobileMenu) {
        console.error('Elemento #mobile-menu no encontrado');
        return;
    }
    
    if (!navLinks) {
        console.error('Elemento .nav-links no encontrado');
        return;
    }

    // 1. Evento para abrir/cerrar el menú al tocar el ícono de hamburguesa
    mobileMenu.addEventListener('click', (e) => {
        e.stopPropagation();
        navLinks.classList.toggle('active');
    });

    // 2. Cerrar el menú cuando se hace clic en cualquier enlace
    const links = document.querySelectorAll('.nav-links a');
    links.forEach(link => {
        link.addEventListener('click', () => {
            navLinks.classList.remove('active');
        });
    });

    // 3. Cerrar menú al redimensionar a pantalla grande
    window.addEventListener('resize', () => {
        if (window.innerWidth > 768) {
            navLinks.classList.remove('active');
        }
    });
    
    // 4. Cerrar el menú si se hace clic afuera de él
    document.addEventListener('click', (e) => {
        if (!mobileMenu.contains(e.target) && !navLinks.contains(e.target)) {
            navLinks.classList.remove('active');
        }
    });

    // ============== FORMULARIO DE CONSULTA ==============
    
    // Inicializar EmailJS - REEMPLAZA CON TU PUBLIC KEY
    // Obtenerlo en: https://dashboard.emailjs.com/admin/account
    emailjs.init('zOz-P2BKIYaQJHONq');

    const formConsulta = document.getElementById('form-consulta');
    const mensajeRespuesta = document.getElementById('mensaje-respuesta');
    const btnSubmit = formConsulta ? formConsulta.querySelector('.btn-submit') : null;
    const COOLDOWN_MS = 45000;
    const COOLDOWN_STORAGE_KEY = 'consulta_cooldown_until';
    const submitTextOriginal = btnSubmit ? btnSubmit.textContent : 'Enviar Consulta';
    let isSubmitting = false;
    let cooldownInterval = null;

    function getRemainingCooldownMs() {
        const cooldownUntil = Number(localStorage.getItem(COOLDOWN_STORAGE_KEY) || 0);
        const remaining = cooldownUntil - Date.now();
        return remaining > 0 ? remaining : 0;
    }

    function actualizarEstadoBoton(restanteMs, forzarBloqueo = false) {
        if (!btnSubmit) return;

        const bloqueadoPorCooldown = restanteMs > 0;
        const bloqueado = forzarBloqueo || bloqueadoPorCooldown;
        btnSubmit.disabled = bloqueado;

        if (forzarBloqueo) {
            btnSubmit.textContent = 'Enviando...';
            return;
        }

        if (bloqueadoPorCooldown) {
            const segundos = Math.ceil(restanteMs / 1000);
            btnSubmit.textContent = `Espera ${segundos}s`;
        } else {
            btnSubmit.textContent = submitTextOriginal;
        }
    }

    function iniciarCooldown(duracionMs) {
        const cooldownUntil = Date.now() + duracionMs;
        localStorage.setItem(COOLDOWN_STORAGE_KEY, String(cooldownUntil));

        if (cooldownInterval) {
            clearInterval(cooldownInterval);
        }

        actualizarEstadoBoton(duracionMs);

        cooldownInterval = setInterval(() => {
            const restante = getRemainingCooldownMs();
            actualizarEstadoBoton(restante);

            if (restante <= 0) {
                clearInterval(cooldownInterval);
                cooldownInterval = null;
                localStorage.removeItem(COOLDOWN_STORAGE_KEY);
            }
        }, 1000);
    }

    const cooldownInicial = getRemainingCooldownMs();
    if (cooldownInicial > 0) {
        iniciarCooldown(cooldownInicial);
    }

    formConsulta.addEventListener('submit', async (e) => {
        e.preventDefault();

        if (isSubmitting) {
            return;
        }

        const restanteCooldown = getRemainingCooldownMs();
        if (restanteCooldown > 0) {
            const segundos = Math.ceil(restanteCooldown / 1000);
            mostrarMensaje(`Esperá ${segundos} segundos antes de enviar otra consulta.`, 'error');
            actualizarEstadoBoton(restanteCooldown);
            return;
        }

        // Verificar reCAPTCHA
        const recaptchaResponse = grecaptcha.getResponse();
        
        if (!recaptchaResponse) {
            mostrarMensaje('Por favor, completa el reCAPTCHA', 'error');
            return;
        }

        // Obtener datos del formulario
        const nombre = document.getElementById('nombre').value;
        const email = document.getElementById('email').value;
        const telefono = document.getElementById('telefono').value;
        const mensaje = document.getElementById('mensaje').value;

        // Parámetros para el email
        const templateParams = {
            nombre: nombre,
            email: email,
            telefono: telefono,
            mensaje: mensaje
        };

        try {
            isSubmitting = true;
            actualizarEstadoBoton(0, true);

            // Enviar email - REEMPLAZA CON TU SERVICE ID Y TEMPLATE ID
            // Service ID: obtenerlo en https://dashboard.emailjs.com/admin
            // Template ID: crear una plantilla en el dashboard
            const response = await emailjs.send(
                'service_0podq7k',
                'template_mp6i6cg',
                templateParams
            );

            if (response.status === 200) {
                mostrarMensaje('¡Consulta enviada correctamente! Te contactaremos pronto.', 'exito');
                formConsulta.reset();
                grecaptcha.reset();
                iniciarCooldown(COOLDOWN_MS);
            }
        } catch (error) {
            console.error('Error:', error);
            mostrarMensaje('Error al enviar la consulta. Intenta nuevamente.', 'error');
            actualizarEstadoBoton(0);
        } finally {
            isSubmitting = false;

            if (getRemainingCooldownMs() <= 0) {
                actualizarEstadoBoton(0);
            }
        }
    });

    function mostrarMensaje(texto, tipo) {
        mensajeRespuesta.textContent = texto;
        mensajeRespuesta.className = `mensaje-respuesta ${tipo}`;
        
        // Ocultar mensaje después de 5 segundos
        setTimeout(() => {
            mensajeRespuesta.className = 'mensaje-respuesta';
            mensajeRespuesta.textContent = '';
        }, 5000);
    }

    // ============== CAROUSEL DE EMPRESAS ==============
    const carouselTrack = document.getElementById('carousel-track');
    const carouselPrev = document.getElementById('carousel-prev');
    const carouselNext = document.getElementById('carousel-next');
    const carouselWrapper = document.querySelector('.carousel-wrapper');
    
    if (carouselTrack) {
        let currentIndex = 3; // Empezar en los logos reales 
        const totalLogos = 15;
        const cloneOffset = 3;
        
        // Variables para el auto-scroll
        let autoScrollInterval;
        let isAutoScrollPaused = false;
        const autoScrollDelay = 2500; // 2.5 segundos entre cada cambio - más lento para mejor visualización
        
        // Función para obtener el ancho dinámicamente
        function getSlideWidth() {
            const slide = carouselTrack.querySelector('.carousel-slide');
            if (slide) {
                const slideStyles = window.getComputedStyle(slide);
                const trackStyles = window.getComputedStyle(carouselTrack);
                const width = parseFloat(slideStyles.width);
                const gap = parseFloat(trackStyles.gap) || (window.innerWidth <= 768 ? 8 : 32); // gap más pequeño en móviles
                return width + gap;
            }
            // Fallback responsive
            return window.innerWidth <= 768 ? 188 : 232; // 180px + 8px gap en móviles, 200px + 32px gap en desktop
        }
        
        // Función para actualizar la posición
        function updateCarousel(animate = true) {
            const slideWidth = getSlideWidth();
            const offset = -currentIndex * slideWidth;
            
            if (animate) {
                carouselTrack.style.transition = 'transform 0.5s ease-in-out';
            } else {
                carouselTrack.style.transition = 'none';
            }
            carouselTrack.style.transform = `translateX(${offset}px)`;
        }
        
        // Función para ir al siguiente slide
        function nextSlide() {
            currentIndex++;
            updateCarousel(true);
            
            // Si llegamos a los clones al final, resetear sin que se vea
            if (currentIndex >= cloneOffset + totalLogos) {
                setTimeout(() => {
                    currentIndex = cloneOffset;
                    updateCarousel(false);
                }, 500);
            }
        }
        
        // Función para iniciar el auto-scroll
        function startAutoScroll() {
            if (autoScrollInterval) {
                clearInterval(autoScrollInterval);
            }
            
            autoScrollInterval = setInterval(() => {
                if (!isAutoScrollPaused) {
                    nextSlide();
                }
            }, autoScrollDelay);
        }
        
        // Función para pausar el auto-scroll
        function pauseAutoScroll() {
            if (autoScrollInterval) {
                clearInterval(autoScrollInterval);
                autoScrollInterval = null;
            }
        }
        
        // Pausar auto-scroll al hacer hover sobre el carrusel
        if (carouselWrapper) {
            carouselWrapper.addEventListener('mouseenter', () => {
                isAutoScrollPaused = true;
            });
            
            carouselWrapper.addEventListener('mouseleave', () => {
                isAutoScrollPaused = false;
            });
        }
        
        // Manejo de eventos para botones (ocultos pero funcionales si se necesitan)
        if (carouselNext) {
            carouselNext.addEventListener('click', nextSlide);
        }
        
        if (carouselPrev) {
            carouselPrev.addEventListener('click', () => {
                currentIndex--;
                updateCarousel(true);
                
                // Si vamos antes de los logos reales, saltar a los clones al final
                if (currentIndex < cloneOffset) {
                    setTimeout(() => {
                        currentIndex = cloneOffset + totalLogos - 1;
                        updateCarousel(false);
                    }, 500);
                }
            });
        }
        
        // Manejar redimensionado de ventana
        window.addEventListener('resize', () => {
            updateCarousel(false);
        });
        
        // Pausar cuando la pestaña no está activa
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                pauseAutoScroll();
            } else {
                startAutoScroll();
            }
        });
        
        // Inicializar carrusel después de que se cargue todo
        setTimeout(() => {
            updateCarousel(false);
            startAutoScroll();
        }, 100);
        
    } else {
        console.error('Elemento carousel-track no encontrado');
    }

    // ============== CAROUSELES DE GALERÍA ==============
    const trabajoCarouseles = document.querySelectorAll('[data-carousel]');

    trabajoCarouseles.forEach((carousel) => {
        const track = carousel.querySelector('.testimonios-track');
        const prevBtn = carousel.querySelector('[data-action="prev"]');
        const nextBtn = carousel.querySelector('[data-action="next"]');

        if (!track || !prevBtn || !nextBtn) {
            return;
        }

        const totalSlides = Number(track.dataset.total) || 0;
        let currentIndex = 0;

        function getSlideWidth() {
            const card = track.querySelector('.testimonio-card');
            if (!card) {
                return window.innerWidth <= 768 ? window.innerWidth : 352;
            }

            const cardStyles = window.getComputedStyle(card);
            const trackStyles = window.getComputedStyle(track);
            const width = parseFloat(cardStyles.width);
            const gap = parseFloat(trackStyles.columnGap || trackStyles.gap || '0');
            return width + gap;
        }

        function updateCarousel(animate = true) {
            const slideWidth = getSlideWidth();
            const offset = -currentIndex * slideWidth;
            track.style.transition = animate ? 'transform 0.4s ease' : 'none';
            track.style.transform = `translateX(${offset}px)`;
        }

        nextBtn.addEventListener('click', () => {
            if (totalSlides <= 1) {
                return;
            }

            currentIndex = (currentIndex + 1) % totalSlides;
            updateCarousel(true);
        });

        prevBtn.addEventListener('click', () => {
            if (totalSlides <= 1) {
                return;
            }

            currentIndex = (currentIndex - 1 + totalSlides) % totalSlides;
            updateCarousel(true);
        });

        window.addEventListener('resize', () => updateCarousel(false));
        updateCarousel(false);
    });
    
    
    // ============== MENÚ DESPLEGABLE DE SERVICIOS ==============
    // Este código está integrado arriba en la sección del men hamburguesa
    
});