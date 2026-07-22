import React, { useState, useEffect } from 'react';
import { sanitizeInput } from '../utils/sanitization.js';
import { logTelemetry } from '../utils/telemetry.js';

// Custom Regex patterns for strict input validation
const PATTERNS = {
  hookName: /^[a-zA-Z0-9\s-_]{3,50}$/, // 3-50 alphanumeric characters
  endpointUrl: /^https:\/\/[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}(\/[a-zA-Z0-9._~:/?#[\]@!$&'()*+,;=-]*)?$/, // Secure HTTPS URL
  timeoutMs: /^(?:[1-9][0-9]{2,3}|10000)$/, // 100ms - 10000ms
  retryCount: /^[0-5]$/, // 0 to 5 retries
};

export default function ComplexValidationHooksForm() {
  const [step, setStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  
  const [formData, setFormData] = useState({
    hookName: '',
    endpointUrl: '',
    timeoutMs: '3000',
    retryCount: '3',
    environment: 'production',
  });

  const [errors, setErrors] = useState({});

  // Offline / Persistence: Load saved draft on initial render
  useEffect(() => {
    const savedData = localStorage.getItem('draft_validation_hook');
    if (savedData) {
      try {
        setFormData(JSON.parse(savedData));
      } catch (e) {
        console.error('Failed to parse cached form data', e);
      }
    }
  }, []);

  // Sync state changes safely to local storage & sanitize inputs
  const updateFormField = (field, rawValue) => {
    const sanitizedValue = sanitizeInput(rawValue);
    const updatedForm = { ...formData, [field]: sanitizedValue };
    
    setFormData(updatedForm);
    localStorage.setItem('draft_validation_hook', JSON.stringify(updatedForm));

    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: null }));
    }
  };

  // Step Validation Logic
  const validateStep = (currentStep) => {
    const newErrors = {};

    if (currentStep === 1) {
      if (!PATTERNS.hookName.test(formData.hookName)) {
        newErrors.hookName = 'Hook Name must be 3-50 alphanumeric characters.';
      }
      if (!PATTERNS.endpointUrl.test(formData.endpointUrl)) {
        newErrors.endpointUrl = 'Must be a valid secure endpoint (e.g., https://api.domain.com/hook).';
      }
    }

    if (currentStep === 2) {
      if (!PATTERNS.timeoutMs.test(formData.timeoutMs)) {
        newErrors.timeoutMs = 'Timeout must be a number between 100ms and 10000ms.';
      }
      if (!PATTERNS.retryCount.test(formData.retryCount)) {
        newErrors.retryCount = 'Retries must be between 0 and 5.';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = (e) => {
    e.preventDefault();
    if (validateStep(step)) {
      logTelemetry(`Completed Step ${step}`);
      setStep((prev) => prev + 1);
    }
  };

  const handleBack = () => {
    setStep((prev) => prev - 1);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateStep(step)) return;

    setIsLoading(true);
    logTelemetry('Submitting Validation Hook Form', { payload: formData });

    // Handle spotty connectivity with simulated network delay
    setTimeout(() => {
      setIsLoading(false);
      setIsSubmitted(true);
      localStorage.removeItem('draft_validation_hook');
      logTelemetry('Hook Successfully Provisioned');
    }, 2000);
  };

  const handleReset = () => {
    setFormData({
      hookName: '',
      endpointUrl: '',
      timeoutMs: '3000',
      retryCount: '3',
      environment: 'production',
    });
    setErrors({});
    setStep(1);
    setIsSubmitted(false);
  };

  if (isSubmitted) {
    return (
      <div className="w-full max-w-xl mx-auto my-8 p-8 bg-black text-white rounded border border-gray-800 shadow-2xl">
        <h2 className="text-2xl font-bold tracking-tight mb-4">Hook Configured Successfully</h2>
        <p className="text-gray-400 mb-6 font-mono text-sm">
          Your new validation hook is now active in <span className="text-white font-semibold">{formData.environment}</span>.
        </p>
        <button
          onClick={handleReset}
          className="w-full py-3 bg-white text-black font-semibold hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-white transition"
          aria-label="Create another validation hook"
        >
          Create Another Hook
        </button>
      </div>
    );
  }

  return (
    <div className="w-full max-w-xl mx-auto my-8 p-8 bg-black text-white rounded border border-gray-800 shadow-2xl">
      <div className="border-b border-gray-800 pb-4 mb-6">
        <h1 className="text-xl font-bold uppercase tracking-wider text-gray-100">
          Complex Validation Hook Setup
        </h1>
        <p className="text-xs font-mono text-gray-400 mt-1">Step {step} of 2</p>
      </div>

      <form onSubmit={step === 2 ? handleSubmit : handleNext} noValidate>
        {step === 1 && (
          <div className="space-y-6">
            <div>
              <label htmlFor="hookName" className="block text-sm font-medium mb-2 text-gray-300">
                Hook Identification Name <span className="text-gray-500">*</span>
              </label>
              <input
                id="hookName"
                name="hookName"
                type="text"
                required
                aria-required="true"
                aria-invalid={!!errors.hookName}
                aria-describedby={errors.hookName ? 'hookName-error' : undefined}
                value={formData.hookName}
                onChange={(e) => updateFormField('hookName', e.target.value)}
                placeholder="e.g., inventory-pre-flight-check"
                className={`w-full px-4 py-2 bg-gray-900 text-white border ${
                  errors.hookName ? 'border-red-500' : 'border-gray-700'
                } focus:outline-none focus:border-white transition`}
              />
              {errors.hookName && (
                <p id="hookName-error" className="mt-2 text-xs text-red-500 font-mono" role="alert">
                  {errors.hookName}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="endpointUrl" className="block text-sm font-medium mb-2 text-gray-300">
                Target Endpoint URL (HTTPS) <span className="text-gray-500">*</span>
              </label>
              <input
                id="endpointUrl"
                name="endpointUrl"
                type="url"
                required
                aria-required="true"
                aria-invalid={!!errors.endpointUrl}
                aria-describedby={errors.endpointUrl ? 'endpointUrl-error' : undefined}
                value={formData.endpointUrl}
                onChange={(e) => updateFormField('endpointUrl', e.target.value)}
                placeholder="https://api.subscriptions.internal/validate"
                className={`w-full px-4 py-2 bg-gray-900 text-white border ${
                  errors.endpointUrl ? 'border-red-500' : 'border-gray-700'
                } focus:outline-none focus:border-white transition`}
              />
              {errors.endpointUrl && (
                <p id="endpointUrl-error" className="mt-2 text-xs text-red-500 font-mono" role="alert">
                  {errors.endpointUrl}
                </p>
              )}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6">
            <div>
              <label htmlFor="timeoutMs" className="block text-sm font-medium mb-2 text-gray-300">
                Execution Timeout (ms) <span className="text-gray-500">*</span>
              </label>
              <input
                id="timeoutMs"
                name="timeoutMs"
                type="number"
                required
                aria-required="true"
                aria-invalid={!!errors.timeoutMs}
                aria-describedby={errors.timeoutMs ? 'timeoutMs-error' : undefined}
                value={formData.timeoutMs}
                onChange={(e) => updateFormField('timeoutMs', e.target.value)}
                className={`w-full px-4 py-2 bg-gray-900 text-white border ${
                  errors.timeoutMs ? 'border-red-500' : 'border-gray-700'
                } focus:outline-none focus:border-white transition`}
              />
              {errors.timeoutMs && (
                <p id="timeoutMs-error" className="mt-2 text-xs text-red-500 font-mono" role="alert">
                  {errors.timeoutMs}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="retryCount" className="block text-sm font-medium mb-2 text-gray-300">
                Maximum Retry Attempts (0-5) <span className="text-gray-500">*</span>
              </label>
              <input
                id="retryCount"
                name="retryCount"
                type="number"
                min="0"
                max="5"
                required
                aria-required="true"
                aria-invalid={!!errors.retryCount}
                aria-describedby={errors.retryCount ? 'retryCount-error' : undefined}
                value={formData.retryCount}
                onChange={(e) => updateFormField('retryCount', e.target.value)}
                className={`w-full px-4 py-2 bg-gray-900 text-white border ${
                  errors.retryCount ? 'border-red-500' : 'border-gray-700'
                } focus:outline-none focus:border-white transition`}
              />
              {errors.retryCount && (
                <p id="retryCount-error" className="mt-2 text-xs text-red-500 font-mono" role="alert">
                  {errors.retryCount}
                </p>
              )}
            </div>
          </div>
        )}

        <div className="mt-8 pt-4 border-t border-gray-800 flex justify-between items-center space-x-4">
          {step > 1 ? (
            <button
              type="button"
              onClick={handleBack}
              disabled={isLoading}
              className="px-4 py-2 border border-gray-700 text-gray-300 font-semibold hover:bg-gray-900 focus:outline-none focus:ring-1 focus:ring-white transition disabled:opacity-50"
              aria-label="Go back to previous step"
            >
              Back
            </button>
          ) : <div />}

          {step < 2 ? (
            <button
              type="submit"
              className="px-6 py-2 bg-white text-black font-semibold hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-white transition"
              aria-label="Continue to next step"
            >
              Next Step
            </button>
          ) : (
            <button
              type="submit"
              disabled={isLoading}
              className="px-6 py-2 bg-white text-black font-semibold hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-white transition flex items-center space-x-2 disabled:opacity-50"
              aria-label="Submit Form and Deploy Hook"
            >
              {isLoading ? (
                <>
                  <svg
                    className="animate-spin -ml-1 mr-2 h-4 w-4 text-black"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                  <span>Processing...</span>
                </>
              ) : (
                <span>Deploy Hook</span>
              )}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}