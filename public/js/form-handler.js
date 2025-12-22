/**
 * Oriundo Startup Chile - Form Handler
 * Manejador de formularios siguiendo patrón MVC
 */

// ===== MODELO DE FORMULARIO =====
const FormModel = {
    // Configuración
    config: {
        minNameLength: 2,
        maxNameLength: 100,
        minCommentLength: 10,
        maxCommentLength: 1000,
        phonePattern: /^(\+?56)?[\s-]?[1-9][\s-]?\d{4}[\s-]?\d{4}$/,
        emailPattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    },

    // Estado del formulario
    state: {
        isSubmitting: false,
        errors: {},
        data: {
            nombre: '',
            telefono: '',
            email: '',
            servicio: '',
            comentario: ''
        }
    },

    // Validar campo individual
    validateField(field, value) {
        const errors = {};

        switch (field) {
            case 'nombre':
                if (!value || value.trim().length < this.config.minNameLength) {
                    errors[field] = `El nombre debe tener al menos ${this.config.minNameLength} caracteres`;
                } else if (value.trim().length > this.config.maxNameLength) {
                    errors[field] = `El nombre no puede exceder ${this.config.maxNameLength} caracteres`;
                } else if (!/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/.test(value.trim())) {
                    errors[field] = 'El nombre solo puede contener letras y espacios';
                }
                break;

            case 'telefono':
                if (!value || !this.config.phonePattern.test(value.replace(/\s/g, ''))) {
                    errors[field] = 'Ingrese un número de teléfono válido (ej: +56 9 1234 5678)';
                }
                break;

            case 'email':
                if (!value || !this.config.emailPattern.test(value.trim())) {
                    errors[field] = 'Ingrese un email válido';
                }
                break;

            case 'comentario':
                if (!value || value.trim().length < this.config.minCommentLength) {
                    errors[field] = `El comentario debe tener al menos ${this.config.minCommentLength} caracteres`;
                } else if (value.trim().length > this.config.maxCommentLength) {
                    errors[field] = `El comentario no puede exceder ${this.config.maxCommentLength} caracteres`;
                }
                break;
        }

        return errors;
    },

    // Validar todo el formulario
    validateForm(data) {
        let allErrors = {};

        Object.keys(data).forEach(field => {
            if (field === 'servicio') return; // Servicio es opcional

            const fieldErrors = this.validateField(field, data[field]);
            allErrors = { ...allErrors, ...fieldErrors };
        });

        this.state.errors = allErrors;
        return Object.keys(allErrors).length === 0;
    },

    // Actualizar datos
    updateData(field, value) {
        this.state.data[field] = value;
        
        // Validar campo en tiempo real
        const fieldErrors = this.validateField(field, value);
        
        if (Object.keys(fieldErrors).length > 0) {
            this.state.errors[field] = fieldErrors[field];
        } else {
            delete this.state.errors[field];
        }
    },

    // Limpiar formulario
    reset() {
        this.state.data = {
            nombre: '',
            telefono: '',
            email: '',
            servicio: '',
            comentario: ''
        };
        this.state.errors = {};
        this.state.isSubmitting = false;
    },

    // Formatear datos para envío
    formatDataForSubmission() {
        return {
            ...this.state.data,
            telefono: this.formatPhone(this.state.data.telefono),
            timestamp: new Date().toISOString(),
            source: 'website',
            userAgent: navigator.userAgent,
            referrer: document.referrer || 'direct'
        };
    },

    // Formatear teléfono
    formatPhone(phone) {
        let cleaned = phone.replace(/\D/g, '');
        
        if (cleaned.startsWith('56')) {
            return '+' + cleaned;
        } else if (cleaned.startsWith('9') && cleaned.length === 9) {
            return '+56' + cleaned;
        } else if (cleaned.length === 8) {
            return '+569' + cleaned;
        }
        
        return phone;
    }
};

// ===== VISTA DE FORMULARIO =====
const FormView = {
    // Referencias DOM
    elements: {
        form: null,
        fields: {},
        submitButton: null,
        errorContainer: null
    },

    // Inicializar vista
    init() {
        this.elements.form = document.getElementById('contactForm');
        
        if (this.elements.form) {
            this.elements.fields = {
                nombre: this.elements.form.querySelector('#nombre'),
                telefono: this.elements.form.querySelector('#telefono'),
                email: this.elements.form.querySelector('#email'),
                servicio: this.elements.form.querySelector('#servicio'),
                comentario: this.elements.form.querySelector('#comentario')
            };
            
            this.elements.submitButton = this.elements.form.querySelector('button[type="submit"]');
            this.createErrorContainer();
        }
    },

    // Crear contenedor de errores
    createErrorContainer() {
        this.elements.errorContainer = document.createElement('div');
        this.elements.errorContainer.className = 'form-errors';
        this.elements.errorContainer.style.cssText = `
            background: #fee;
            border: 1px solid #fcc;
            border-radius: 8px;
            padding: 15px;
            margin-bottom: 20px;
            display: none;
        `;
        
        if (this.elements.form) {
            this.elements.form.insertBefore(this.elements.errorContainer, this.elements.form.firstChild);
        }
    },

    // Mostrar errores de campo
    showFieldError(field, message) {
        const fieldElement = this.elements.fields[field];
        if (!fieldElement) return;

        // Remover error anterior
        this.clearFieldError(field);

        // Agregar clase de error
        fieldElement.classList.add('error');
        fieldElement.style.borderColor = '#e74c3c';

        // Crear mensaje de error
        const errorElement = document.createElement('div');
        errorElement.className = 'field-error';
        errorElement.textContent = message;
        errorElement.style.cssText = `
            color: #e74c3c;
            font-size: 0.9rem;
            margin-top: 5px;
            font-weight: 500;
        `;

        // Insertar después del campo
        fieldElement.parentNode.appendChild(errorElement);
    },

    // Limpiar error de campo
    clearFieldError(field) {
        const fieldElement = this.elements.fields[field];
        if (!fieldElement) return;

        fieldElement.classList.remove('error');
        fieldElement.style.borderColor = '';

        // Remover mensaje de error
        const errorElement = fieldElement.parentNode.querySelector('.field-error');
        if (errorElement) {
            errorElement.remove();
        }
    },

    // Mostrar errores generales
    showGeneralErrors(errors) {
        if (Object.keys(errors).length === 0) {
            this.elements.errorContainer.style.display = 'none';
            return;
        }

        const errorList = Object.entries(errors)
            .map(([field, message]) => `<li><strong>${this.getFieldLabel(field)}:</strong> ${message}</li>`)
            .join('');

        this.elements.errorContainer.innerHTML = `
            <h4 style="margin: 0 0 10px 0; color: #c0392b;">
                <i class="fas fa-exclamation-triangle"></i> Por favor corrige los siguientes errores:
            </h4>
            <ul style="margin: 0; padding-left: 20px;">
                ${errorList}
            </ul>
        `;
        
        this.elements.errorContainer.style.display = 'block';
    },

    // Obtener etiqueta de campo
    getFieldLabel(field) {
        const labels = {
            nombre: 'Nombre',
            telefono: 'Teléfono',
            email: 'Email',
            servicio: 'Servicio',
            comentario: 'Comentario'
        };
        return labels[field] || field;
    },

    // Estado de carga del botón
    setSubmitButtonLoading(loading) {
        if (!this.elements.submitButton) return;

        if (loading) {
            this.elements.submitButton.classList.add('loading');
            this.elements.submitButton.innerHTML = `
                <i class="fas fa-spinner fa-spin"></i>
                Enviando...
            `;
            this.elements.submitButton.disabled = true;
        } else {
            this.elements.submitButton.classList.remove('loading');
            this.elements.submitButton.innerHTML = `
                <i class="fas fa-paper-plane"></i>
                Enviar Solicitud
            `;
            this.elements.submitButton.disabled = false;
        }
    },

    // Limpiar todos los errores
    clearAllErrors() {
        Object.keys(this.elements.fields).forEach(field => {
            this.clearFieldError(field);
        });
        this.elements.errorContainer.style.display = 'none';
    },

    // Limpiar formulario
    clearForm() {
        if (this.elements.form) {
            this.elements.form.reset();
        }
        this.clearAllErrors();
    },

    // Obtener datos del formulario
    getFormData() {
        const data = {};
        Object.entries(this.elements.fields).forEach(([field, element]) => {
            if (element) {
                data[field] = element.value.trim();
            }
        });
        return data;
    },

    // Establecer datos del formulario
    setFormData(data) {
        Object.entries(data).forEach(([field, value]) => {
            const element = this.elements.fields[field];
            if (element) {
                element.value = value;
            }
        });
    },

    // Animar campo con error
    shakeField(field) {
        const element = this.elements.fields[field];
        if (element) {
            element.style.animation = 'shake 0.5s';
            setTimeout(() => {
                element.style.animation = '';
            }, 500);
        }
    }
};

// ===== CONTROLADOR DE FORMULARIO =====
const FormController = {
    // Inicializar
    init() {
        FormView.init();
        this.setupEventListeners();
        console.log('Form Handler inicializado');
    },

    // Configurar event listeners
    setupEventListeners() {
        if (!FormView.elements.form) return;

        // Submit del formulario
        FormView.elements.form.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleSubmit();
        });

        // Validación en tiempo real
        Object.entries(FormView.elements.fields).forEach(([field, element]) => {
            if (element) {
                // Blur event para validación
                element.addEventListener('blur', () => {
                    this.validateField(field, element.value);
                });

                // Input event para limpiar errores mientras escribe
                element.addEventListener('input', () => {
                    if (FormModel.state.errors[field]) {
                        FormView.clearFieldError(field);
                        delete FormModel.state.errors[field];
                    }
                    FormModel.updateData(field, element.value);
                });

                // Formateo especial para teléfono
                if (field === 'telefono') {
                    element.addEventListener('input', (e) => {
                        this.formatPhoneInput(e.target);
                    });
                }
            }
        });

        // Prevenir envío con Enter en campos de texto (excepto textarea)
        FormView.elements.form.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && e.target.type !== 'textarea') {
                e.preventDefault();
            }
        });
    },

    // Validar campo individual
    validateField(field, value) {
        const errors = FormModel.validateField(field, value);
        
        if (Object.keys(errors).length > 0) {
            FormView.showFieldError(field, errors[field]);
            FormView.shakeField(field);
        } else {
            FormView.clearFieldError(field);
        }
        
        return Object.keys(errors).length === 0;
    },

    // Formatear entrada de teléfono
    formatPhoneInput(input) {
        let value = input.value.replace(/\D/g, '');
        
        if (value.length > 0) {
            if (value.startsWith('56')) {
                // Formato internacional: +56 9 1234 5678
                if (value.length > 2) {
                    value = '+56 ' + value.substring(2);
                }
                if (value.length > 7) {
                    value = value.substring(0, 7) + ' ' + value.substring(7);
                }
                if (value.length > 12) {
                    value = value.substring(0, 12) + ' ' + value.substring(12, 16);
                }
            } else {
                // Formato nacional: 9 1234 5678
                if (value.length > 1) {
                    value = value.substring(0, 1) + ' ' + value.substring(1);
                }
                if (value.length > 6) {
                    value = value.substring(0, 6) + ' ' + value.substring(6, 10);
                }
            }
        }
        
        input.value = value;
    },

    // Manejar envío del formulario
    async handleSubmit() {
        if (FormModel.state.isSubmitting) return;

        // Obtener datos del formulario
        const formData = FormView.getFormData();
        
        // Validar formulario
        const isValid = FormModel.validateForm(formData);
        
        if (!isValid) {
            FormView.showGeneralErrors(FormModel.state.errors);
            this.scrollToErrors();
            return;
        }

        // Limpiar errores anteriores
        FormView.clearAllErrors();

        try {
            FormModel.state.isSubmitting = true;
            FormView.setSubmitButtonLoading(true);

            // Actualizar modelo con datos del formulario
            Object.entries(formData).forEach(([field, value]) => {
                FormModel.updateData(field, value);
            });

            // Formatear datos para envío
            const submissionData = FormModel.formatDataForSubmission();

            // Simular envío (aquí integrarías con Firebase o tu backend)
            await this.submitToFirebase(submissionData);

            // Mostrar éxito
            this.showSuccessMessage(submissionData);
            
            // Limpiar formulario
            FormModel.reset();
            FormView.clearForm();

        } catch (error) {
            console.error
        }
    }
}