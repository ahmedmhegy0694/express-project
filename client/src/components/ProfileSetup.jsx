import { useMemo, useState } from 'react';
import { api } from '../api.js';
import { ACTIVITY_OPTIONS, ymd, weightUnit } from '../calc.js';

// Unit conversion helpers for the form only.
const LB_PER_KG = 2.2046226218;
const CM_PER_IN = 2.54;

function toKg(value, units) {
  return units === 'imperial' ? Number(value) / LB_PER_KG : Number(value);
}
function toCm(value, units) {
  return units === 'imperial' ? Number(value) * CM_PER_IN : Number(value);
}

function defaultTargetDate() {
  const d = new Date();
  d.setMonth(d.getMonth() + 3); // a sensible 3-month default
  return ymd(d);
}

const STEPS = ['About you', 'Your body', 'Your goal'];

export default function ProfileSetup({ existing, onSaved, onError }) {
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [units, setUnits] = useState(existing?.units || 'metric');

  // Seed the form from an existing profile when editing.
  const [form, setForm] = useState(() => {
    if (existing) {
      const u = existing.units || 'metric';
      return {
        name: existing.name,
        sex: existing.sex,
        age: String(existing.age),
        height: String(
          u === 'imperial'
            ? round(existing.heightCm / CM_PER_IN)
            : existing.heightCm
        ),
        weight: String(
          u === 'imperial' ? round(existing.weightKg * LB_PER_KG) : existing.weightKg
        ),
        goalWeight: String(
          u === 'imperial'
            ? round(existing.goalWeightKg * LB_PER_KG)
            : existing.goalWeightKg
        ),
        activityLevel: existing.activityLevel,
        startDate: existing.startDate,
        targetDate: existing.targetDate,
      };
    }
    return {
      name: '',
      sex: 'male',
      age: '',
      height: '',
      weight: '',
      goalWeight: '',
      activityLevel: 'moderate',
      startDate: ymd(new Date()),
      targetDate: defaultTargetDate(),
    };
  });

  function set(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  const wUnit = weightUnit(units);
  const hUnit = units === 'imperial' ? 'in' : 'cm';

  // Validate the fields belonging to the current step.
  const stepErrors = useMemo(() => validateStep(step, form), [step, form]);

  async function handleSubmit() {
    setSubmitting(true);
    try {
      const payload = {
        id: existing?.id,
        name: form.name.trim(),
        sex: form.sex,
        age: Number(form.age),
        heightCm: round(toCm(form.height, units)),
        weightKg: round1(toKg(form.weight, units)),
        goalWeightKg: round1(toKg(form.goalWeight, units)),
        activityLevel: form.activityLevel,
        startDate: form.startDate,
        targetDate: form.targetDate,
        units,
      };
      const saved = await api.createProfile(payload);
      onSaved(saved);
    } catch (err) {
      onError?.(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="card setup">
      <div className="setup-head">
        <h1>{existing ? 'Update your goal' : "Let's set up your profile"}</h1>
        <p className="muted">
          A few quick questions to estimate your maintenance calories and chart
          a path to your goal weight.
        </p>
        <div className="stepper">
          {STEPS.map((label, i) => (
            <div key={label} className={`step ${i === step ? 'active' : ''} ${i < step ? 'done' : ''}`}>
              <span className="step-dot">{i + 1}</span>
              <span className="step-label">{label}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="unit-toggle">
        <span className="muted">Units:</span>
        <button
          className={units === 'metric' ? 'pill active' : 'pill'}
          onClick={() => setUnits('metric')}
          type="button"
        >
          Metric (kg, cm)
        </button>
        <button
          className={units === 'imperial' ? 'pill active' : 'pill'}
          onClick={() => setUnits('imperial')}
          type="button"
        >
          Imperial (lb, in)
        </button>
      </div>

      {step === 0 && (
        <div className="form-grid">
          <Field label="Your name">
            <input
              value={form.name}
              onChange={(e) => set('name', e.target.value)}
              placeholder="e.g. Alex"
            />
          </Field>
          <Field label="Sex (for BMR estimate)">
            <div className="segmented">
              <button
                type="button"
                className={form.sex === 'male' ? 'active' : ''}
                onClick={() => set('sex', 'male')}
              >
                Male
              </button>
              <button
                type="button"
                className={form.sex === 'female' ? 'active' : ''}
                onClick={() => set('sex', 'female')}
              >
                Female
              </button>
            </div>
          </Field>
          <Field label="Age">
            <input
              type="number"
              value={form.age}
              onChange={(e) => set('age', e.target.value)}
              placeholder="years"
              min="1"
            />
          </Field>
        </div>
      )}

      {step === 1 && (
        <div className="form-grid">
          <Field label={`Height (${hUnit})`}>
            <input
              type="number"
              value={form.height}
              onChange={(e) => set('height', e.target.value)}
              placeholder={hUnit}
            />
          </Field>
          <Field label={`Current weight (${wUnit})`}>
            <input
              type="number"
              value={form.weight}
              onChange={(e) => set('weight', e.target.value)}
              placeholder={wUnit}
            />
          </Field>
          <Field label="Activity level" full>
            <select
              value={form.activityLevel}
              onChange={(e) => set('activityLevel', e.target.value)}
            >
              {ACTIVITY_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label} — {o.hint}
                </option>
              ))}
            </select>
          </Field>
        </div>
      )}

      {step === 2 && (
        <div className="form-grid">
          <Field label={`Goal weight (${wUnit})`}>
            <input
              type="number"
              value={form.goalWeight}
              onChange={(e) => set('goalWeight', e.target.value)}
              placeholder={wUnit}
            />
          </Field>
          <Field label="Start date">
            <input
              type="date"
              value={form.startDate}
              onChange={(e) => set('startDate', e.target.value)}
            />
          </Field>
          <Field label="Target date">
            <input
              type="date"
              value={form.targetDate}
              onChange={(e) => set('targetDate', e.target.value)}
            />
          </Field>
        </div>
      )}

      {stepErrors.length > 0 && (
        <ul className="field-errors">
          {stepErrors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}

      <div className="setup-actions">
        {step > 0 && (
          <button className="btn-ghost" onClick={() => setStep((s) => s - 1)} type="button">
            Back
          </button>
        )}
        <div className="spacer" />
        {step < STEPS.length - 1 ? (
          <button
            className="btn"
            disabled={stepErrors.length > 0}
            onClick={() => setStep((s) => s + 1)}
            type="button"
          >
            Continue
          </button>
        ) : (
          <button
            className="btn"
            disabled={stepErrors.length > 0 || submitting}
            onClick={handleSubmit}
            type="button"
          >
            {submitting ? 'Saving…' : existing ? 'Save changes' : 'Create my plan'}
          </button>
        )}
      </div>
    </div>
  );
}

function Field({ label, children, full }) {
  return (
    <label className={`field ${full ? 'full' : ''}`}>
      <span className="field-label">{label}</span>
      {children}
    </label>
  );
}

function validateStep(step, form) {
  const errs = [];
  if (step === 0) {
    if (!form.name.trim()) errs.push('Please enter your name.');
    const age = Number(form.age);
    if (!age || age <= 0 || age > 120) errs.push('Enter a valid age.');
  }
  if (step === 1) {
    if (!(Number(form.height) > 0)) errs.push('Enter a valid height.');
    if (!(Number(form.weight) > 0)) errs.push('Enter a valid current weight.');
  }
  if (step === 2) {
    if (!(Number(form.goalWeight) > 0)) errs.push('Enter a valid goal weight.');
    if (Number(form.goalWeight) >= Number(form.weight)) {
      errs.push('Goal weight should be below your current weight.');
    }
    if (new Date(form.targetDate) <= new Date(form.startDate)) {
      errs.push('Target date must be after the start date.');
    }
  }
  return errs;
}

function round(n) {
  return Math.round(n);
}
function round1(n) {
  return Math.round(n * 10) / 10;
}
