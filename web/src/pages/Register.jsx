import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useMeta } from '../context/MetaContext.jsx';
import { ApiError } from '../lib/api.js';
import { AuthLayout } from './Login.jsx';
import { Button, Checkbox, Field, Input, Pill, Select } from '../components/ui.jsx';

export function RegisterPage() {
  const { register } = useAuth();
  const { categories } = useMeta();
  const navigate = useNavigate();
  const toast = useToast();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirm: '',
    role: 'REQUESTER',
    department: '',
    zone: '',
    skills: [],
  });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [emailTaken, setEmailTaken] = useState(null);

  const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));

  const toggleSkill = (key) =>
    setForm((current) => ({
      ...current,
      skills: current.skills.includes(key) ? current.skills.filter((skill) => skill !== key) : [...current.skills, key],
    }));

  const submit = async (event) => {
    event.preventDefault();
    setErrors({});
    setMessage(null);

    // Catch the two mistakes that make a brand-new account impossible to sign in
    // with later: a mistyped password and a password under the 8-char minimum.
    if (form.password.length < 8) {
      setErrors({ password: 'Use at least 8 characters.' });
      setMessage('Please check the highlighted fields.');
      return;
    }
    if (form.password !== form.confirm) {
      setErrors({ confirm: 'Both passwords must match.' });
      setMessage('Please check the highlighted fields.');
      return;
    }

    setLoading(true);
    try {
      const { confirm: _confirm, ...payload } = form;
      const user = await register({
        ...payload,
        department: form.department || null,
        zone: form.zone || null,
        skills: form.role === 'TECHNICIAN' ? form.skills : [],
      });
      toast.success('Account created', `Welcome to FixFlow, ${user.name.split(' ')[0]}.`);
      navigate('/', { replace: true });
    } catch (caught) {
      if (caught instanceof ApiError) {
        setErrors(caught.details ?? {});
        setMessage(caught.message);
        // The address already has an account: point at the sign-in form with the
        // email filled in instead of leaving the user stuck on this page.
        if (caught.status === 409) setEmailTaken(form.email.trim());
      } else {
        setMessage('Could not create your account.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      <div className="surface surface-raised p-6 sm:p-7">
        <h2 className="text-xl font-bold text-ink-100">Create your FixFlow account</h2>
        <p className="mt-1 text-xs text-ink-400">
          Reporters raise and track issues. Technicians also get a work queue and can update job status.
        </p>

        <form className="mt-5 space-y-4" onSubmit={submit}>
          <Field label="Full name" required error={errors.name}>
            <Input
              name="name"
              autoComplete="name"
              value={form.name}
              onChange={set('name')}
              placeholder="Alex Morgan"
              required
              invalid={Boolean(errors.name)}
            />
          </Field>

          <Field label="Work email" required error={errors.email}>
            <Input
              type="email"
              name="email"
              autoComplete="email"
              value={form.email}
              onChange={set('email')}
              placeholder="alex@company.com"
              required
              invalid={Boolean(errors.email)}
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Password" required error={errors.password} hint="At least 8 characters.">
              <Input
                type="password"
                name="new-password"
                autoComplete="new-password"
                value={form.password}
                onChange={set('password')}
                placeholder="••••••••"
                minLength={8}
                required
                invalid={Boolean(errors.password)}
              />
            </Field>

            <Field label="Repeat password" required error={errors.confirm}>
              <Input
                type="password"
                name="confirm-password"
                autoComplete="new-password"
                value={form.confirm}
                onChange={set('confirm')}
                placeholder="••••••••"
                minLength={8}
                required
                invalid={Boolean(errors.confirm)}
              />
            </Field>
          </div>

          <Field
            label="I am joining as"
            error={errors.role}
            hint="Public signup covers reporters and technicians. Manager and administrator accounts are created by an existing admin — they cannot be self-registered."
          >
            <Select value={form.role} onChange={set('role')}>
              <option value="REQUESTER">Reporter — raise and track issues</option>
              <option value="TECHNICIAN">Technician — carry out and close jobs</option>
            </Select>
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Department / site" error={errors.department}>
              <Input value={form.department} onChange={set('department')} placeholder="Atrium Tower" />
            </Field>
            <Field label="Zone" error={errors.zone}>
              <Input value={form.zone} onChange={set('zone')} placeholder="North Zone" />
            </Field>
          </div>

          {form.role === 'TECHNICIAN' ? (
            <Field label="Trades you cover" hint="Used by the auto-assignment engine.">
              <div className="flex flex-wrap gap-1.5 rounded-xl border border-ink-400/18 bg-ink-925/50 p-2.5">
                {categories.map((category) => (
                  <label key={category.key} className="cursor-pointer">
                    <input
                      type="checkbox"
                      className="peer sr-only"
                      checked={form.skills.includes(category.key)}
                      onChange={() => toggleSkill(category.key)}
                    />
                    <span className="chip border-ink-400/25 bg-ink-850 text-ink-300 peer-checked:border-brand-400/60 peer-checked:bg-brand-500/20 peer-checked:text-brand-700">
                      <span aria-hidden>{category.icon}</span>
                      {category.name}
                    </span>
                  </label>
                ))}
              </div>
            </Field>
          ) : null}

          <Checkbox label="I agree to the fair-use demo terms" defaultChecked />

          {message ? (
            <p className="rounded-xl border border-danger-400/35 bg-danger-500/10 px-3 py-2 text-xs text-danger-400">
              {message}
              {emailTaken ? (
                <>
                  {' '}
                  <Link to="/login" state={{ email: emailTaken }} className="font-semibold underline">
                    Sign in with this email
                  </Link>
                </>
              ) : null}
            </p>
          ) : null}

          <Button type="submit" variant="primary" size="lg" className="w-full" loading={loading}>
            Create account
          </Button>
        </form>

        <div className="mt-4 flex items-center justify-between gap-3">
          <p className="text-xs text-ink-400">
            Already registered?{' '}
            <Link to="/login" className="font-semibold text-brand-600 hover:text-brand-700">
              Sign in
            </Link>
          </p>
          <Pill tone="neutral">No credit card</Pill>
        </div>

        <div className="surface mt-4 p-4">
          <p className="text-[11px] font-bold tracking-[0.14em] text-ink-300 uppercase">
            Staff accounts
          </p>
          <p className="mt-1.5 text-[11px] leading-relaxed text-ink-400">
            Managers and administrators are invited by an administrator under{' '}
            <span className="text-ink-200">Settings → User accounts</span>, then sign in through their
            own portal:
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Link
              to="/manager/login"
              className="rounded-lg border border-ink-400/25 bg-ink-925 px-2 py-1 text-[11px] text-ink-200 hover:border-brand-400/45 hover:text-brand-600"
            >
              Manager sign-in
            </Link>
            <Link
              to="/admin/login"
              className="rounded-lg border border-ink-400/25 bg-ink-925 px-2 py-1 text-[11px] text-ink-200 hover:border-brand-400/45 hover:text-brand-600"
            >
              Administrator sign-in
            </Link>
          </div>
        </div>
      </div>
    </AuthLayout>
  );
}
