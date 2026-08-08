/**
 * Form Input and File Upload Validation Helpers
 */

export const validator = {
  isValidEmail(email) {
    if (!email) return false;
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email.trim());
  },

  isValidPhone(phone) {
    if (!phone) return true; // Optional unless required
    const re = /^[0-9+\-\s()]{7,15}$/;
    return re.test(phone.trim());
  },

  isValidPassword(password) {
    return password && password.length >= 6;
  },

  validateImageFile(file, maxMb = 5) {
    if (!file) return { valid: false, message: 'No file selected.' };
    
    const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
    if (!validTypes.includes(file.type)) {
      return { valid: false, message: 'Only JPEG, PNG, and WEBP image files are allowed.' };
    }

    const maxBytes = maxMb * 1024 * 1024;
    if (file.size > maxBytes) {
      return { valid: false, message: `File size exceeds the ${maxMb}MB maximum limit.` };
    }

    return { valid: true };
  },

  markInvalid(element, errorMessage) {
    element.classList.add('is-invalid');
    let errorSpan = element.parentElement.querySelector('.form-error');
    if (!errorSpan) {
      errorSpan = document.createElement('div');
      errorSpan.className = 'form-error';
      element.parentElement.appendChild(errorSpan);
    }
    errorSpan.textContent = errorMessage;
    errorSpan.style.display = 'block';
  },

  clearInvalid(element) {
    element.classList.remove('is-invalid');
    const errorSpan = element.parentElement.querySelector('.form-error');
    if (errorSpan) {
      errorSpan.style.display = 'none';
      errorSpan.textContent = '';
    }
  }
};
