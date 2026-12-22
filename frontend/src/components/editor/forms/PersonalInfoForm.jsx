import { useEffect, useState } from 'react';
import {
  Upload,
  X,
  Check,
  User,
  MapPin,
  Loader2,
  AlertTriangle,
  Info,
  Plus,
  Trash2,
  Eye,
  EyeOff,
  ChevronUp,
  ChevronDown,
} from 'lucide-react';
import { parsePhoneNumberFromString } from 'libphonenumber-js';
import { personalInfoSchema } from '../../../utils/validation';
import { validationService } from '../../../services/validationService';
import { ADDITIONAL_INFO_OPTIONS } from '../../../constants/defaultResume';

export default function PersonalInfoForm({ data = {}, onChange, onSaveSection }) {
  const [errors, setErrors] = useState({});
  const [savedNotice, setSavedNotice] = useState(false);
  const [locChecking, setLocChecking] = useState(false);
  const [locResult, setLocResult] = useState(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  const additionalFields = Array.isArray(data.additionalFields) ? data.additionalFields : [];

  useEffect(() => {
    setSavedNotice(false);
  }, [data]);

  const updateField = (field, value) => {
    const patch = { [field]: value };
    if (field === 'location') {
      patch.locationVerified = false;
      patch.locationMetadata = null;
      setLocResult(null);
    }
    onChange({ ...data, ...patch });
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const handleAddAdditionalField = (option) => {
    const id = `add-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const nextItem = {
      id,
      type: option.type,
      label: option.type === 'custom' ? 'Custom Field' : option.label,
      value: '',
      isUrl: option.isUrl,
      hidden: false,
    };
    onChange({
      ...data,
      additionalFields: [...additionalFields, nextItem],
    });
    setPickerOpen(false);
  };

  const updateAdditionalField = (index, patch) => {
    const next = additionalFields.map((item, idx) => (idx === index ? { ...item, ...patch } : item));
    onChange({ ...data, additionalFields: next });
  };

  const removeAdditionalField = (index) => {
    onChange({
      ...data,
      additionalFields: additionalFields.filter((_, idx) => idx !== index),
    });
  };

  const moveAdditionalField = (index, dir) => {
    const target = index + dir;
    if (target < 0 || target >= additionalFields.length) return;
    const next = [...additionalFields];
    [next[index], next[target]] = [next[target], next[index]];
    onChange({ ...data, additionalFields: next });
  };

  const handleVerifyLocation = async () => {
    if (!data.location?.trim()) {
      setLocResult({
        status: 'NOT APPLICABLE',
        message: 'Location is optional. Enter a city/country to verify.',
      });
      return;
    }
    setLocChecking(true);
    try {
      const res = await validationService.verifyLocation(data.location);
      setLocResult(res);
    } catch {
      setLocResult({
        status: 'VERIFICATION UNAVAILABLE',
        message: 'Verification unavailable (could not reach geocoding API).',
      });
    } finally {
      setLocChecking(false);
    }
  };

  const handleConfirmNormalizedLocation = () => {
    if (!locResult?.normalizedLocation) return;
    onChange({
      ...data,
      location: locResult.normalizedLocation,
      locationVerified: true,
      locationMetadata: {
        city: locResult.city,
        state: locResult.state,
        country: locResult.country,
        provider: locResult.provider,
      },
    });
    setLocResult((prev) => (prev ? { ...prev, requiresConfirmation: false, confirmed: true } : prev));
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrors((prev) => ({ ...prev, profilePhoto: 'Please select an image file (PNG, JPG, WebP).' }));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxSide = 256;
        const scale = Math.min(maxSide / img.width, maxSide / img.height, 1);
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL('image/jpeg', 0.85);
        updateField('profilePhoto', compressed);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  const handleValidateAndSave = (e) => {
    e.preventDefault();
    const nextErrors = {};
    const parsed = personalInfoSchema.safeParse(data);
    if (!parsed.success) {
      parsed.error.issues.forEach((issue) => {
        const key = issue.path[0];
        if (key && !nextErrors[key]) nextErrors[key] = issue.message;
      });
    }
    const phoneTrim = String(data.phone || '').trim();
    const parsedPhone = phoneTrim
      ? parsePhoneNumberFromString(phoneTrim, phoneTrim.startsWith('+') ? undefined : 'IN')
      : null;
    if (!phoneTrim) {
      nextErrors.phone = 'Indian phone number is required (e.g., +91 9876543210 or 10-digit mobile).';
    } else if (!parsedPhone || !parsedPhone.isValid()) {
      nextErrors.phone = 'Enter a valid Indian (+91) or international phone number.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSavedNotice(true);
    if (onSaveSection) onSaveSection('Personal Information');
  };

  const phoneHint = (() => {
    const ph = String(data.phone || '').trim();
    if (!ph) return null;
    const parsed = parsePhoneNumberFromString(ph, ph.startsWith('+') ? undefined : 'IN');
    if (!parsed || !parsed.isValid()) {
      return 'Enter a 10-digit Indian number (+91 default) or international format with country code.';
    }
    return null;
  })();

  const handlePhoneBlur = () => {
    const ph = String(data.phone || '').trim();
    if (!ph || ph.startsWith('+')) return;
    const parsed = parsePhoneNumberFromString(ph, 'IN');
    if (parsed && parsed.isValid()) {
      updateField('phone', parsed.formatInternational());
    }
  };

  const coreFields = [
    { key: 'fullName', label: 'Full Name', required: true, placeholder: 'Rahul Sharma', type: 'text', fullWidth: true },
    { key: 'professionalTitle', label: 'Professional Title', required: false, placeholder: 'Software Engineer / Final-Year B.Tech Student', type: 'text', fullWidth: true },
    { key: 'email', label: 'Email Address', required: true, placeholder: 'rahul.sharma@example.com', type: 'email' },
    { key: 'phone', label: 'Phone Number (+91)', required: true, placeholder: '+91 9876543210', type: 'text', onBlur: handlePhoneBlur },
    { key: 'location', label: 'City, State, India', required: false, placeholder: 'Jaipur, Rajasthan, India', type: 'text', fullWidth: true },
    { key: 'linkedin', label: 'LinkedIn URL', required: false, placeholder: 'https://www.linkedin.com/in/rahul-sharma-dev', type: 'url' },
    { key: 'github', label: 'GitHub URL', required: false, placeholder: 'https://github.com/rahulsharma-dev', type: 'url' },
    { key: 'leetcode', label: 'LeetCode URL', required: false, placeholder: 'https://leetcode.com/u/rahulsharma_dev', type: 'url' },
    { key: 'portfolio', label: 'Portfolio URL', required: false, placeholder: 'https://rahulsharma.dev', type: 'url' },
  ];

  return (
    <form onSubmit={handleValidateAndSave} className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-bold text-slate-900">Personal Information</h3>
          <p className="text-xs text-slate-500">
            Mandatory core fields remain fixed; optional links &amp; custom fields only render when filled.
          </p>
        </div>
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 transition-colors"
        >
          <Check className="w-3.5 h-3.5" />
          {savedNotice ? 'Saved' : 'Save Section'}
        </button>
      </div>

      {/* Optional Profile Photo */}
      <div className="flex items-center gap-4 p-3.5 rounded-xl border border-slate-200 bg-white">
        {data.profilePhoto ? (
          <img
            src={data.profilePhoto}
            alt="Profile preview"
            className="w-14 h-14 rounded-full object-cover border border-slate-300"
          />
        ) : (
          <div className="w-14 h-14 rounded-full bg-slate-100 flex items-center justify-center text-slate-500">
            <User className="w-6 h-6" />
          </div>
        )}
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold text-slate-800">Profile Photo (Optional)</p>
          <p className="text-[11px] text-slate-500">Shown in photo-ready templates like Modern, Two-Column &amp; Creative.</p>
          {errors.profilePhoto && <p className="text-xs text-rose-600 mt-0.5">{errors.profilePhoto}</p>}
        </div>
        <div className="flex items-center gap-2">
          <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50">
            <Upload className="w-3.5 h-3.5" />
            Upload
            <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
          </label>
          {data.profilePhoto && (
            <button
              type="button"
              onClick={() => updateField('profilePhoto', '')}
              className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 border border-slate-200 bg-white"
              title="Remove photo"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* CORE INFORMATION */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100">
          <span className="text-[11px] font-bold uppercase tracking-widest text-slate-700">
            CORE INFORMATION
          </span>
          <span className="text-[11px] text-slate-400">Fixed predefined fields</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {coreFields.map((f) => {
            const isLocation = f.key === 'location';
            return (
              <div key={f.key} className={f.fullWidth ? 'sm:col-span-2' : ''}>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-slate-700">
                    {f.label}
                    {f.required ? (
                      <span className="text-rose-600 ml-0.5">*</span>
                    ) : (
                      <span className="text-[11px] font-normal text-slate-400 ml-1">(Optional)</span>
                    )}
                  </label>
                </div>
                <div className={isLocation ? 'flex gap-2' : ''}>
                  <input
                    type={f.type}
                    value={data[f.key] || ''}
                    onChange={(e) => updateField(f.key, e.target.value)}
                    onBlur={f.onBlur}
                    placeholder={f.placeholder}
                    className={`w-full px-3 py-2 rounded-xl border text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                      errors[f.key] ? 'border-rose-400' : 'border-slate-200'
                    }`}
                  />
                  {isLocation && (
                    <button
                      type="button"
                      onClick={handleVerifyLocation}
                      disabled={locChecking}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 shrink-0 disabled:opacity-60"
                    >
                      {locChecking ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <MapPin className="w-3.5 h-3.5 text-blue-600" />
                      )}
                      {locChecking ? 'Checking...' : 'Verify Location'}
                    </button>
                  )}
                </div>

                {errors[f.key] && <p className="text-[11px] text-rose-600 mt-1">{errors[f.key]}</p>}
                {f.key === 'phone' && !errors.phone && phoneHint && (
                  <p className="text-[11px] text-amber-700 mt-1">{phoneHint}</p>
                )}

                {isLocation && locResult && (
                  <div
                    className={`mt-2 rounded-xl border p-2.5 text-xs flex flex-wrap items-center justify-between gap-2 ${
                      locResult.status === 'PASSED'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                        : locResult.status === 'VERIFICATION UNAVAILABLE'
                        ? 'bg-slate-50 border-slate-200 text-slate-700'
                        : 'bg-amber-50 border-amber-200 text-amber-900'
                    }`}
                  >
                    <div className="flex items-start gap-2 flex-1 min-w-0">
                      {locResult.status === 'PASSED' ? (
                        <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      ) : locResult.status === 'VERIFICATION UNAVAILABLE' ? (
                        <Info className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0">
                        {locResult.status === 'PASSED' ? (
                          <>
                            <p className="font-semibold">
                              Geographical match ({locResult.provider}): {locResult.normalizedLocation}
                            </p>
                            <p className="text-[11px] opacity-80">
                              {[locResult.city, locResult.state, locResult.country].filter(Boolean).join(' • ')}
                            </p>
                          </>
                        ) : (
                          <p className="font-medium">
                            {locResult.status}: {locResult.message}
                          </p>
                        )}
                      </div>
                    </div>
                    {locResult.status === 'PASSED' && locResult.requiresConfirmation && !locResult.confirmed && (
                      <button
                        type="button"
                        onClick={handleConfirmNormalizedLocation}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-emerald-600 text-white hover:bg-emerald-700 shrink-0"
                      >
                        Confirm Normalized Location
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* ADDITIONAL INFORMATION */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-widest text-slate-700">
              ADDITIONAL INFORMATION
            </span>
            <p className="text-[11px] text-slate-400">
              Optional coding profiles, websites, or custom fields — hidden or blank fields never appear in PDF.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setPickerOpen((o) => !o)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-blue-600 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            + Add More Information
          </button>
        </div>

        {pickerOpen && (
          <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-3 space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-slate-800">Select Optional Profile or Custom Field</p>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {ADDITIONAL_INFO_OPTIONS.map((opt) => (
                <button
                  key={opt.type}
                  type="button"
                  onClick={() => handleAddAdditionalField(opt)}
                  className="text-left px-2.5 py-2 rounded-lg border border-slate-200 bg-white hover:border-blue-400 hover:bg-blue-50 text-xs font-medium text-slate-700 transition-colors"
                >
                  + {opt.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {additionalFields.length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-3">
            No additional fields added yet. Click &ldquo;+ Add More Information&rdquo; to include HackerRank, Kaggle, Medium, or custom fields.
          </p>
        ) : (
          <div className="space-y-3">
            {additionalFields.map((item, idx) => {
              const optionMeta = ADDITIONAL_INFO_OPTIONS.find((o) => o.type === item.type);
              return (
                <div
                  key={item.id || idx}
                  className={`rounded-xl border p-3 space-y-2 transition-colors ${
                    item.hidden ? 'border-slate-200 bg-slate-50 opacity-65' : 'border-slate-200 bg-slate-50/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="text"
                      value={item.label}
                      onChange={(e) => updateAdditionalField(idx, { label: e.target.value })}
                      placeholder="Field Label"
                      aria-label="Additional field label"
                      className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 flex-1 max-w-[200px]"
                    />
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => moveAdditionalField(idx, -1)}
                        disabled={idx === 0}
                        className="p-1 rounded hover:bg-slate-200/70 text-slate-500 disabled:opacity-30"
                        title="Move up"
                      >
                        <ChevronUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveAdditionalField(idx, 1)}
                        disabled={idx === additionalFields.length - 1}
                        className="p-1 rounded hover:bg-slate-200/70 text-slate-500 disabled:opacity-30"
                        title="Move down"
                      >
                        <ChevronDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => updateAdditionalField(idx, { hidden: !item.hidden })}
                        className="p-1 rounded hover:bg-slate-200/70 text-slate-600"
                        title={item.hidden ? 'Show in preview' : 'Hide from preview'}
                      >
                        {item.hidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeAdditionalField(idx)}
                        className="p-1 rounded hover:bg-rose-50 text-slate-400 hover:text-rose-600"
                        title="Remove field"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <input
                    type={item.isUrl ? 'url' : 'text'}
                    value={item.value || ''}
                    onChange={(e) => updateAdditionalField(idx, { value: e.target.value })}
                    placeholder={optionMeta?.placeholder || 'Enter URL or value...'}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>
    </form>
  );
}
