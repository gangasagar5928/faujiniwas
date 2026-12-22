import { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import {
  sendPhoneOtp,
  verifyPhoneOtp,
  cleanupRecaptcha,
  signInWithEmail,
  signUpWithEmail,
  resetPassword,
  signInWithGoogle,
  normalizeError,
} from '../../services/api';
import { checkRateLimit, checkLoginRate } from '../../services/security';
import { useUiStore } from '../../store/uiStore';
import { isValidEmail, isValidIndianPhone, validatePasswordStrength } from '../../utils/validation';
import { env, STORAGE_KEYS } from '../../config';
import { writeJsonStorage } from '../../utils/storage';

const springTap = { whileTap: { scale: 0.97 }, transition: { type: 'spring', stiffness: 400, damping: 24 } };

/**
 * Reusable Phone OTP Form (shared by PostModal & ProfileModal).
 */
export function PhoneOtpForm({
  containerId = 'recaptcha-container',
  onSuccess,
  allowDevFallback = false,
  submitLabel = 'Verify & Login ✅',
}) {
  const showToast = useUiStore((s) => s.showToast);
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const confirmationRef = useRef(null);

  const handleSendOtp = async () => {
    if (!isValidIndianPhone(phone)) return showToast('Enter valid 10-digit number', 'err');

    const rl = checkRateLimit('otp');
    if (!rl.allowed) return showToast(rl.message, 'err');

    const loginRate = await checkLoginRate(phone);
    if (!loginRate.allowed) {
      return showToast(`Too many attempts. Try again in ${loginRate.waitMinutes} mins.`, 'err');
    }

    setLoading(true);
    try {
      confirmationRef.current = await sendPhoneOtp(phone, containerId, () => {
        showToast('Session expired. Try again.', 'err');
      });
      setOtpSent(true);
      showToast(`OTP sent to +91 ${phone} 💬`, 'ok');
    } catch (err) {
      cleanupRecaptcha(containerId);
      if (allowDevFallback && env.isDev && env.features.enableDevMockAuth) {
        showToast('SMS limit reached. Auto-logging in via Offline Demo! 👤', 'ok');
        writeJsonStorage(
          STORAGE_KEYS.MOCK_USER,
          {
            uid: `mock_user_${phone}`,
            phoneNumber: `+91${phone}`,
            displayName: `Officer ${phone.slice(-4)}`,
            email: 'demo@faujiniwas.com',
          },
          'local'
        );
        setTimeout(() => window.location.reload(), 1200);
      } else {
        showToast(`Could not send OTP: ${normalizeError(err).userMessage}`, 'err');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (otp.length < 6) return;
    setLoading(true);
    try {
      await verifyPhoneOtp(confirmationRef.current, otp);
      showToast('Logged in successfully! ✅', 'ok');
      onSuccess?.();
    } catch (err) {
      showToast(normalizeError(err).userMessage, 'err');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = () => {
    setOtpSent(false);
    setOtp('');
    cleanupRecaptcha(containerId);
  };

  if (!otpSent) {
    return (
      <>
        <div style={{ display: 'flex', gap: 8, marginBottom: 9 }}>
          <div
            style={{
              background: 'var(--bg)',
              border: '1px solid var(--border2)',
              color: 'var(--text)',
              borderRadius: 10,
              padding: '11px',
              fontSize: 14,
              flexShrink: 0,
            }}
          >
            +91
          </div>
          <input
            className="fi"
            type="tel"
            placeholder="10-digit Mobile Number"
            maxLength={10}
            style={{ marginBottom: 0 }}
            value={phone}
            onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
          />
        </div>
        <motion.button
          type="button"
          className="bp liquid-glass-chip fluid-press"
          onClick={handleSendOtp}
          disabled={loading || phone.length < 10}
          {...springTap}
        >
          {loading ? 'Sending OTP…' : 'Get OTP 💬'}
        </motion.button>
        <div id={containerId} style={{ marginTop: 12, display: 'flex', justifyContent: 'center' }} />
      </>
    );
  }

  return (
    <>
      <p style={{ color: 'var(--muted)', fontSize: 12, marginBottom: 10, textAlign: 'center' }}>
        OTP sent to <strong style={{ color: 'var(--text)' }}>+91 {phone}</strong>
      </p>
      <input
        className="fi"
        type="number"
        placeholder="Enter 6-digit OTP"
        value={otp}
        onChange={(e) => setOtp(e.target.value.slice(0, 6))}
      />
      <motion.button
        type="button"
        className="bp liquid-glass-chip fluid-press"
        onClick={handleVerifyOtp}
        disabled={loading || otp.length < 6}
        {...springTap}
      >
        {loading ? 'Verifying…' : submitLabel}
      </motion.button>
      <motion.button
        type="button"
        onClick={handleResend}
        style={{
          background: 'none',
          border: 'none',
          color: 'var(--accent)',
          fontSize: 13,
          marginTop: 10,
          cursor: 'pointer',
          width: '100%',
          textAlign: 'center',
        }}
        {...springTap}
      >
        ↩ Wrong number / Resend OTP
      </motion.button>
    </>
  );
}

/**
 * Full Auth Panel supporting Phone OTP, Email/Password, and Google OAuth.
 */
export function MultiMethodAuthForm({ onSuccess }) {
  const showToast = useUiStore((s) => s.showToast);
  const [useEmail, setUseEmail] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleEmailAuth = async () => {
    if (!email || !password) return showToast('Enter email and password', 'err');
    if (!isValidEmail(email)) return showToast('Enter a valid email address', 'err');

    const rl = checkRateLimit('login');
    if (!rl.allowed) return showToast(rl.message, 'err');

    if (isSignUp) {
      const pwdCheck = validatePasswordStrength(password);
      if (!pwdCheck.valid) return showToast(pwdCheck.message, 'err');
    }

    setLoading(true);
    try {
      if (isSignUp) {
        await signUpWithEmail(email, password);
        showToast('Account created and logged in! 🎉', 'ok');
      } else {
        await signInWithEmail(email, password);
        showToast('Logged in successfully! 👤', 'ok');
      }
      onSuccess?.();
    } catch (err) {
      showToast(normalizeError(err).userMessage, 'err');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordReset = async () => {
    if (!email.trim()) return showToast('Enter your email address first', 'err');
    const rl = checkRateLimit('login');
    if (!rl.allowed) return showToast(rl.message, 'err');

    setLoading(true);
    try {
      await resetPassword(email);
      showToast('Password reset link sent to your email! ✉️', 'ok', 6000);
    } catch (err) {
      showToast(normalizeError(err).userMessage, 'err');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    try {
      await signInWithGoogle();
      showToast('Logged in with Google! 👤', 'ok');
      onSuccess?.();
    } catch (err) {
      showToast(normalizeError(err).userMessage, 'err');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <p style={{ color: 'var(--muted)', fontSize: 13, marginBottom: 16, textAlign: 'center' }}>
        Sign in or register to access your housing dashboard.
      </p>

      <div style={{ display: 'flex', borderBottom: '1px solid var(--border2)', marginBottom: 16 }}>
        {[
          { id: false, label: '📱 Mobile OTP' },
          { id: true, label: '✉️ Email / Password' },
        ].map((tab) => (
          <motion.button
            key={String(tab.id)}
            type="button"
            onClick={() => setUseEmail(tab.id)}
            style={{
              flex: 1,
              padding: '8px',
              background: 'none',
              border: 'none',
              borderBottom: useEmail === tab.id ? '2px solid var(--accent)' : 'none',
              color: useEmail === tab.id ? 'var(--text)' : 'var(--muted)',
              fontWeight: useEmail === tab.id ? 'bold' : 'normal',
              cursor: 'pointer',
              fontSize: 12,
            }}
            {...springTap}
          >
            {tab.label}
          </motion.button>
        ))}
      </div>

      {useEmail ? (
        <>
          <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
            {[
              { signUp: false, label: 'Sign In' },
              { signUp: true, label: 'Create Account' },
            ].map((mode) => (
              <button
                key={mode.label}
                type="button"
                onClick={() => setIsSignUp(mode.signUp)}
                style={{
                  flex: 1,
                  padding: '6px 10px',
                  background: isSignUp === mode.signUp ? 'var(--accent)' : 'rgba(255,255,255,0.05)',
                  color: isSignUp === mode.signUp ? '#fff' : 'var(--muted)',
                  border: '1px solid var(--border2)',
                  borderRadius: 8,
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {mode.label}
              </button>
            ))}
          </div>
          <input
            className="fi"
            type="email"
            placeholder="Email Address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <input
            className="fi"
            type="password"
            placeholder={isSignUp ? 'Password (min 8 chars, letters + numbers)' : 'Password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={{ marginBottom: 10 }}
          />
          {!isSignUp && (
            <div style={{ textAlign: 'right', marginBottom: 12 }}>
              <button
                type="button"
                onClick={handlePasswordReset}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--accent)',
                  fontSize: 11,
                  cursor: 'pointer',
                  textDecoration: 'underline',
                }}
              >
                Forgot password?
              </button>
            </div>
          )}
          <motion.button
            type="button"
            className="bp liquid-glass-chip fluid-press"
            onClick={handleEmailAuth}
            disabled={loading}
            {...springTap}
          >
            {loading ? 'Processing…' : isSignUp ? 'Create Account 🚀' : 'Sign In 🔑'}
          </motion.button>
        </>
      ) : (
        <PhoneOtpForm containerId="recaptcha-profile" onSuccess={onSuccess} />
      )}

      <div style={{ marginTop: 16, borderTop: '1px solid var(--border2)', paddingTop: 16 }}>
        <p style={{ color: 'var(--muted)', fontSize: 11, textAlign: 'center', marginBottom: 10 }}>
          — or continue with —
        </p>
        <motion.button
          type="button"
          onClick={handleGoogleLogin}
          disabled={loading}
          className="liquid-glass-chip fluid-press"
          style={{
            width: '100%',
            background: 'var(--card)',
            color: 'var(--text)',
            border: '1px solid var(--border2)',
            borderRadius: 10,
            padding: '11px 16px',
            fontSize: 13,
            fontWeight: 700,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 10,
            boxShadow: '0 2px 6px rgba(0,0,0,0.06)',
          }}
          {...springTap}
        >
          <svg width="18" height="18" viewBox="0 0 18 18" xmlns="http://www.w3.org/2000/svg">
            <path d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908C16.658 14.233 17.64 11.926 17.64 9.2Z" fill="#4285F4" />
            <path d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.258c-.806.54-1.836.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332C2.438 15.983 5.482 18 9 18Z" fill="#34A853" />
            <path d="M3.964 10.707A5.41 5.41 0 0 1 3.682 9c0-.59.102-1.167.282-1.707V4.961H.957A8.996 8.996 0 0 0 0 9c0 1.452.347 2.825.957 4.039l3.007-2.332Z" fill="#FBBC05" />
            <path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0 5.482 0 2.438 2.017.957 4.961L3.964 6.293C4.672 4.166 6.656 3.58 9 3.58Z" fill="#EA4335" />
          </svg>
          Continue with Google
        </motion.button>
      </div>
    </div>
  );
}
