/**
 * DT7 Solutions - Unified Mobile Number & Email Validation
 * Enforces 10-digit numeric mobile numbers (0-9 only)
 * and standard trimmed email validation across all website forms.
 */
(function () {
    "use strict";

    var MOBILE_NUMBER_REGEX = /^\d{10}$/;
    var STANDARD_EMAIL_REGEX = /^(?!.*\.\.)[a-zA-Z0-9](?:[a-zA-Z0-9._%+-]*[a-zA-Z0-9])?@[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?)*\.[a-zA-Z]{2,}$/;

    function isMobileInput(el) {
        if (!el || el.tagName !== "INPUT") return false;
        var type = (el.getAttribute("type") || "").toLowerCase();
        var name = (el.getAttribute("name") || "").toLowerCase();
        var id = (el.getAttribute("id") || "").toLowerCase();
        return type === "tel" || name === "phone" || name === "exampleinputphone" || id === "phone" || id === "exampleinputphone";
    }

    function isEmailInput(el) {
        if (!el || el.tagName !== "INPUT") return false;
        var type = (el.getAttribute("type") || "").toLowerCase();
        var name = (el.getAttribute("name") || "").toLowerCase();
        var id = (el.getAttribute("id") || "").toLowerCase();
        return type === "email" || name === "email" || name === "exampleinputemail" || id === "email" || id === "exampleinputemail";
    }

    function sanitizeDigits(value) {
        return String(value || "").replace(/\D/g, "").slice(0, 10);
    }

    function validateMobileValue(rawValue, isRequired, isFinalCheck) {
        var cleaned = sanitizeDigits(rawValue);
        if (!cleaned) {
            if (!isRequired && !isFinalCheck) {
                return { valid: true, cleaned: "", message: "" };
            }
            if (isRequired) {
                return { valid: false, cleaned: "", message: "Please enter your mobile number." };
            }
            return { valid: true, cleaned: "", message: "" };
        }
        if (cleaned.length !== 10 || !MOBILE_NUMBER_REGEX.test(cleaned)) {
            if (!isFinalCheck) {
                return { valid: true, cleaned: cleaned, message: "" };
            }
            return {
                valid: false,
                cleaned: cleaned,
                message: "Please enter a valid 10-digit mobile number."
            };
        }
        return { valid: true, cleaned: cleaned, message: "" };
    }

    function validateEmailValue(rawValue, isRequired) {
        var cleaned = String(rawValue || "").trim();
        if (!cleaned) {
            if (!isRequired) {
                return { valid: true, cleaned: "", message: "" };
            }
            return { valid: false, cleaned: "", message: "Please enter your email address." };
        }
        if (/\s/.test(cleaned) || !STANDARD_EMAIL_REGEX.test(cleaned)) {
            return {
                valid: false,
                cleaned: cleaned,
                message: "Please enter a valid email address (e.g., name@example.com)."
            };
        }
        return { valid: true, cleaned: cleaned, message: "" };
    }

    function findOrCreateErrorElement(input) {
        var form = input.closest("form");
        if (form && form.classList.contains("mc-form")) {
            var parent = form.parentElement || form;
            var mcResp = parent.querySelector(".mc-form__response");
            if (mcResp) return { element: mcResp, isMcResp: true };
            var mcErr = form.querySelector(".dt7-validation-error");
            if (!mcErr) {
                mcErr = document.createElement("div");
                mcErr.className = "dt7-validation-error text-danger mt-2";
                mcErr.style.cssText = "font-size:12px; font-weight:600; display:none;";
                form.appendChild(mcErr);
            }
            return { element: mcErr, isMcResp: false };
        }

        var container = input.closest(".form-group, .mb-3, .mb-2, .col-md-6, .col-md-12") || input.parentElement;
        if (container) {
            var existing = container.querySelector(".invalid-feedback");
            if (existing) return { element: existing, isMcResp: false };
        }

        var sibling = input.nextElementSibling;
        if (sibling && sibling.classList.contains("invalid-feedback")) {
            return { element: sibling, isMcResp: false };
        }

        var feedback = document.createElement("div");
        feedback.className = "invalid-feedback dt7-validation-error";
        feedback.style.fontSize = "12px";
        input.parentNode.insertBefore(feedback, input.nextSibling);
        return { element: feedback, isMcResp: false };
    }

    function showFieldError(input, message) {
        input.classList.remove("is-valid");
        input.classList.add("is-invalid");
        input.setCustomValidity(message || "Invalid value");

        var target = findOrCreateErrorElement(input);
        if (!target || !target.element) return;

        if (target.isMcResp) {
            target.element.classList.remove("successed");
            target.element.classList.add("errored");
            target.element.innerHTML = '<p class="mc-message" style="color:#dc2626; margin:6px 0 0; padding:6px 10px; font-size:13px; font-weight:600;">' + message + "</p>";
            target.element.style.display = "block";
        } else {
            target.element.textContent = message;
            target.element.style.display = "block";
        }
    }

    function clearFieldError(input, markValid) {
        input.classList.remove("is-invalid");
        if (markValid && !isMobileInput(input) && input.value.trim() !== "") {
            input.classList.add("is-valid");
        } else {
            input.classList.remove("is-valid");
        }
        input.setCustomValidity("");

        var target = findOrCreateErrorElement(input);
        if (!target || !target.element) return;

        if (target.isMcResp) {
            target.element.classList.remove("errored");
            target.element.innerHTML = "";
        } else {
            target.element.style.display = "";
        }
    }

    function validateMobileInputElement(input, isFinalCheck) {
        var sanitized = sanitizeDigits(input.value);
        if (input.value !== sanitized) {
            input.value = sanitized;
        }
        var isRequired = input.hasAttribute("required") || isMobileInput(input);
        var wasInvalid = input.classList.contains("is-invalid");
        var res = validateMobileValue(sanitized, isRequired, isFinalCheck || wasInvalid);

        if (!res.valid) {
            showFieldError(input, res.message);
            return false;
        }

        clearFieldError(input, false);
        return isFinalCheck ? (MOBILE_NUMBER_REGEX.test(sanitized)) : true;
    }

    function validateEmailInputElement(input, isFinalCheck) {
        var trimmed = String(input.value || "").trim();
        if (isFinalCheck && input.value !== trimmed) {
            input.value = trimmed;
        }
        var form = input.closest("form");
        var isRequired = input.hasAttribute("required") || (form && form.classList.contains("mc-form")) || isEmailInput(input);
        var wasInvalid = input.classList.contains("is-invalid");

        if (!isFinalCheck && !wasInvalid && trimmed === "") {
            clearFieldError(input, false);
            return true;
        }

        var res = validateEmailValue(trimmed, isRequired);
        if (!res.valid) {
            if (isFinalCheck || wasInvalid) {
                showFieldError(input, res.message);
            }
            return false;
        }

        clearFieldError(input, true);
        return true;
    }

    function validateRequiredInputElement(input, isFinalCheck) {
        if (isMobileInput(input)) return validateMobileInputElement(input, isFinalCheck);
        if (isEmailInput(input)) return validateEmailInputElement(input, isFinalCheck);
        if (!input.hasAttribute("required")) return true;
        if (input.type === "hidden" || input.disabled) return true;
        if (input.classList.contains("math-answer-input") || input.classList.contains("captcha-input-field")) return true;

        var isSelect = input.tagName === "SELECT";
        var isFile = input.type === "file";
        var empty = isFile
            ? (!input.files || input.files.length === 0)
            : (String(input.value || "").trim() === "");

        if (empty) {
            if (isFinalCheck || input.classList.contains("is-invalid")) {
                var msg = isSelect
                    ? "Please select an option."
                    : (isFile ? "Please upload the required file." : "This field is required.");
                showFieldError(input, msg);
            }
            return false;
        }
        clearFieldError(input, true);
        return true;
    }

    function attachMobileHandlers(input) {
        if (input.dataset.dt7MobileBound === "true") return;
        input.dataset.dt7MobileBound = "true";

        input.setAttribute("inputmode", "numeric");
        input.setAttribute("maxlength", "10");
        input.setAttribute("pattern", "^[0-9]{10}$");
        if (!input.getAttribute("autocomplete")) {
            input.setAttribute("autocomplete", "tel-national");
        }

        input.addEventListener("keydown", function (e) {
            if (e.ctrlKey || e.metaKey || e.altKey) return;
            var allowedKeys = [
                "Backspace", "Delete", "Tab", "Escape", "Enter",
                "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"
            ];
            if (allowedKeys.indexOf(e.key) !== -1) return;

            if (!/^[0-9]$/.test(e.key)) {
                e.preventDefault();
                return;
            }

            var hasSelection = input.selectionStart !== input.selectionEnd;
            if (!hasSelection && sanitizeDigits(input.value).length >= 10) {
                e.preventDefault();
            }
        });

        input.addEventListener("beforeinput", function (e) {
            if (e.data && /\D/.test(e.data) && e.inputType && e.inputType.indexOf("insert") === 0) {
                if (e.inputType !== "insertFromPaste") {
                    e.preventDefault();
                }
            }
        });

        input.addEventListener("paste", function (e) {
            var clipboard = (e.clipboardData || window.clipboardData);
            if (!clipboard) return;
            e.preventDefault();
            var pasted = clipboard.getData("text") || "";
            var pastedDigits = pasted.replace(/\D/g, "");
            var current = input.value || "";
            var start = input.selectionStart != null ? input.selectionStart : current.length;
            var end = input.selectionEnd != null ? input.selectionEnd : current.length;
            var combined = (current.slice(0, start) + pastedDigits + current.slice(end)).replace(/\D/g, "").slice(0, 10);
            input.value = combined;
            validateMobileInputElement(input, combined.length === 10);
        });

        input.addEventListener("input", function () {
            validateMobileInputElement(input, false);
        });

        input.addEventListener("change", function () {
            // Handles browser autofill
            validateMobileInputElement(input, true);
        });

        input.addEventListener("blur", function () {
            if (input.value !== "" || input.classList.contains("is-invalid")) {
                validateMobileInputElement(input, true);
            }
        });
    }

    function attachEmailHandlers(input) {
        if (input.dataset.dt7EmailBound === "true") return;
        input.dataset.dt7EmailBound = "true";

        if (!input.getAttribute("autocomplete")) {
            input.setAttribute("autocomplete", "email");
        }

        input.addEventListener("keydown", function (e) {
            if (e.key === " ") {
                e.preventDefault();
            }
        });

        input.addEventListener("input", function () {
            validateEmailInputElement(input, false);
        });

        input.addEventListener("change", function () {
            input.value = String(input.value || "").trim();
            validateEmailInputElement(input, true);
        });

        input.addEventListener("blur", function () {
            input.value = String(input.value || "").trim();
            if (input.value !== "" || input.classList.contains("is-invalid")) {
                validateEmailInputElement(input, true);
            }
        });
    }

    function attachRequiredHandlers(input) {
        if (input.dataset.dt7ReqBound === "true") return;
        input.dataset.dt7ReqBound = "true";

        var evt = input.tagName === "SELECT" || input.type === "file" ? "change" : "input";
        input.addEventListener(evt, function () {
            if (input.classList.contains("is-invalid")) {
                validateRequiredInputElement(input, true);
            }
        });
        input.addEventListener("blur", function () {
            if (input.tagName !== "SELECT" && input.type !== "file" && input.value) {
                input.value = input.value.trim();
            }
            if (input.classList.contains("is-invalid")) {
                validateRequiredInputElement(input, true);
            }
        });
    }

    function bindForm(form) {
        if (!form) return;
        if (form.getAttribute("role") === "search" || form.classList.contains("search-popup__form")) return;

        var fields = form.querySelectorAll("input, textarea, select");
        fields.forEach(function (field) {
            if (isMobileInput(field)) {
                attachMobileHandlers(field);
            } else if (isEmailInput(field)) {
                attachEmailHandlers(field);
            } else if (field.hasAttribute("required")) {
                attachRequiredHandlers(field);
            }
        });
    }

    function validateForm(form) {
        if (!form) return true;
        bindForm(form);

        var isValid = true;
        var firstInvalid = null;
        var fields = form.querySelectorAll("input, textarea, select");

        fields.forEach(function (field) {
            if (field.disabled || field.type === "hidden") return;
            if (field.classList.contains("math-answer-input") || field.classList.contains("captcha-input-field")) return;

            var fieldOk = true;
            if (isMobileInput(field)) {
                fieldOk = validateMobileInputElement(field, true);
            } else if (isEmailInput(field)) {
                fieldOk = validateEmailInputElement(field, true);
            } else if (field.hasAttribute("required")) {
                fieldOk = validateRequiredInputElement(field, true);
            }

            if (!fieldOk) {
                isValid = false;
                if (!firstInvalid) firstInvalid = field;
            }
        });

        if (!isValid && firstInvalid && typeof firstInvalid.focus === "function") {
            firstInvalid.focus();
        }
        return isValid;
    }

    function initAllForms() {
        var forms = document.querySelectorAll("form");
        forms.forEach(bindForm);
    }

    // Capture-phase submit guard: blocks invalid submission across all forms (including jQuery/ajaxChimp)
    document.addEventListener("submit", function (e) {
        var form = e.target;
        if (!form || form.tagName !== "FORM") return;
        if (form.getAttribute("role") === "search" || form.classList.contains("search-popup__form")) return;

        if (!validateForm(form)) {
            e.preventDefault();
            e.stopImmediatePropagation();
            return false;
        }
    }, true);

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initAllForms);
    } else {
        initAllForms();
    }

    window.DT7FormValidator = {
        sanitizeDigits: sanitizeDigits,
        validateMobileValue: validateMobileValue,
        validateEmailValue: validateEmailValue,
        validateMobileInput: validateMobileInputElement,
        validateEmailInput: validateEmailInputElement,
        validateForm: validateForm,
        bindForm: bindForm,
        initAllForms: initAllForms
    };
})();
