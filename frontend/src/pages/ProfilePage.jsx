import React, { useRef, useState } from 'react';
import { UserCircle, Camera, Save, Lock, Bell, Trash2, Eye, EyeOff } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/LoadingSpinner';
import { useTheme } from '../context/ThemeContext';

export default function ProfilePage() {
  const { user, setUser } = useAuth();
  const { showToast } = useToast();
  const { isDark, toggleTheme } = useTheme();
  const fileRef = useRef(null);

  const p = user?.profile || {};
  const [form, setForm] = useState({
    fullName: user?.fullName || '',
    age: p.age || 22,
    gender: p.gender || 'F',
    heightCm: p.heightCm || 165,
    weightKg: p.weightKg || 60,
    activityLevel: p.activityLevel || 'moderate',
    goalType: p.goalType || 'maintain',
    dailyCalorieGoal: p.dailyCalorieGoal || 2000,
    dailyWaterGoalMl: p.dailyWaterGoalMl || 2500,
    skipAlertThreshold: p.skipAlertThreshold || 3,
    remindersEnabled: Boolean(p.remindersEnabled),
    emailNotifications: Boolean(p.emailNotifications),
    skippedMealAlerts: Boolean(p.skippedMealAlerts),
    recalculateGoal: false,
  });

  const [pwdForm, setPwdForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [showPwd, setShowPwd] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPwd, setSavingPwd] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const initials = (user?.fullName || 'U')
    .split(' ')
    .map((s) => s[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  async function handleSaveProfile(e) {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await apiRequest('/profile', {
        method: 'PUT',
        body: {
          ...form,
          age: Number(form.age),
          heightCm: Number(form.heightCm),
          weightKg: Number(form.weightKg),
          dailyCalorieGoal: Number(form.dailyCalorieGoal),
          dailyWaterGoalMl: Number(form.dailyWaterGoalMl),
          skipAlertThreshold: Number(form.skipAlertThreshold),
        },
      });
      setUser(res.user);
      setForm((prev) => ({
        ...prev,
        dailyCalorieGoal: res.user.profile.dailyCalorieGoal,
        dailyWaterGoalMl: res.user.profile.dailyWaterGoalMl,
        recalculateGoal: false,
      }));
      showToast('Profile and preferences saved!', 'success');
    } catch (err) {
      showToast(err.message || 'Could not update profile.', 'error');
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword(e) {
    e.preventDefault();
    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      showToast('New passwords do not match.', 'error');
      return;
    }
    setSavingPwd(true);
    try {
      await apiRequest('/auth/change-password', {
        method: 'POST',
        body: {
          currentPassword: pwdForm.currentPassword,
          newPassword: pwdForm.newPassword,
        },
      });
      setPwdForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      showToast('Password updated successfully!', 'success');
    } catch (err) {
      showToast(err.message || 'Password change failed.', 'error');
    } finally {
      setSavingPwd(false);
    }
  }

  async function handlePhotoSelected(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      showToast('Please select a PNG, JPEG, or WEBP image.', 'error');
      return;
    }
    if (file.size > 1_200_000) {
      showToast('Image must be smaller than 1.2 MB.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      setUploadingPhoto(true);
      try {
        const res = await apiRequest('/profile/photo', {
          method: 'PUT',
          body: { photoUrl: reader.result },
        });
        setUser(res.user);
        showToast('Profile photo updated!', 'success');
      } catch (err) {
        showToast(err.message || 'Photo upload failed.', 'error');
      } finally {
        setUploadingPhoto(false);
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleRemovePhoto() {
    setUploadingPhoto(true);
    try {
      const res = await apiRequest('/profile/photo', {
        method: 'PUT',
        body: { photoUrl: null },
      });
      setUser(res.user);
      showToast('Profile photo removed.', 'success');
    } catch (err) {
      showToast(err.message || 'Could not remove photo.', 'error');
    } finally {
      setUploadingPhoto(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Photo & Identity Header */}
      <div className="card flex items-center justify-between wrap gap-4">
        <div className="flex items-center gap-4">
          <div
            style={{
              width: 82,
              height: 82,
              borderRadius: '50%',
              background: 'var(--emerald-100)',
              color: 'var(--emerald-800)',
              fontSize: '1.6rem',
              fontWeight: 800,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
              border: '3px solid var(--emerald-300)',
              flexShrink: 0,
            }}
          >
            {user?.profile?.photoUrl ? (
              <img src={user.profile.photoUrl} alt={user.fullName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              initials
            )}
          </div>
          <div>
            <h2 style={{ fontSize: '1.35rem', fontWeight: 800 }}>{user?.fullName}</h2>
            <p className="text-sm text-muted">{user?.email}</p>
            <div className="flex gap-2 wrap mt-2">
              <span className="badge badge-emerald">BMI: {user?.profile?.bmi} ({user?.profile?.bmiCategory})</span>
              <span className="badge badge-neutral">BMR: {Math.round(user?.profile?.bmr || 0)} kcal</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={handlePhotoSelected} />
          <button type="button" className="btn btn-secondary btn-sm" disabled={uploadingPhoto} onClick={() => fileRef.current?.click()}>
            <Camera size={15} /> {uploadingPhoto ? 'Uploading...' : 'Change Photo'}
          </button>
          {user?.profile?.photoUrl && (
            <button type="button" className="btn btn-outline btn-sm" disabled={uploadingPhoto} onClick={handleRemovePhoto}>
              <Trash2 size={14} /> Remove
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-dashboard-main" style={{ alignItems: 'start' }}>
        {/* Main Profile Form */}
        <form className="card flex flex-col gap-4" onSubmit={handleSaveProfile}>
          <h3 className="card-title flex items-center gap-2">
            <UserCircle size={19} color="#059669" /> Personal Health Profile
          </h3>

          <div className="form-group">
            <label className="form-label">Full Name</label>
            <input className="input" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} required />
          </div>

          <div className="grid grid-2">
            <div className="form-group">
              <label className="form-label">Age (10–100)</label>
              <input type="number" min={10} max={100} className="input" value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value })} required />
            </div>
            <div className="form-group">
              <label className="form-label">Gender</label>
              <select className="select" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                <option value="F">Female (F)</option>
                <option value="M">Male (M)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-2">
            <div className="form-group">
              <label className="form-label">Height (cm)</label>
              <input type="number" step="0.1" min={50} max={250} className="input" value={form.heightCm} onChange={(e) => setForm({ ...form, heightCm: e.target.value })} required />
            </div>
            <div className="form-group">
              <label className="form-label">Weight (kg)</label>
              <input type="number" step="0.1" min={20} max={250} className="input" value={form.weightKg} onChange={(e) => setForm({ ...form, weightKg: e.target.value })} required />
            </div>
          </div>

          <div className="grid grid-2">
            <div className="form-group">
              <label className="form-label">Activity Level</label>
              <select className="select" value={form.activityLevel} onChange={(e) => setForm({ ...form, activityLevel: e.target.value })}>
                <option value="sedentary">Sedentary</option>
                <option value="light">Lightly Active</option>
                <option value="moderate">Moderately Active</option>
                <option value="active">Very Active</option>
                <option value="very_active">Extra Active</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Wellness Goal</label>
              <select className="select" value={form.goalType} onChange={(e) => setForm({ ...form, goalType: e.target.value })}>
                <option value="lose">Weight Loss</option>
                <option value="maintain">Maintain Weight</option>
                <option value="gain">Healthy Gain</option>
              </select>
            </div>
          </div>

          <div className="grid grid-3" style={{ gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Daily Calorie Goal</label>
              <input type="number" min={1000} max={6000} className="input" value={form.dailyCalorieGoal} onChange={(e) => setForm({ ...form, dailyCalorieGoal: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Water Goal (ml)</label>
              <input type="number" min={500} max={8000} className="input" value={form.dailyWaterGoalMl} onChange={(e) => setForm({ ...form, dailyWaterGoalMl: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Skip Alert Threshold</label>
              <input type="number" min={1} max={10} className="input" value={form.skipAlertThreshold} onChange={(e) => setForm({ ...form, skipAlertThreshold: e.target.value })} />
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm text-secondary" style={{ cursor: 'pointer' }}>
            <input type="checkbox" checked={form.recalculateGoal} onChange={(e) => setForm({ ...form, recalculateGoal: e.target.checked })} style={{ accentColor: '#059669' }} />
            Auto-recalculate recommended calorie &amp; water targets from my BMR/TDEE on save
          </label>

          <div className="divider" style={{ margin: '4px 0' }} />

          <h4 className="flex items-center gap-2" style={{ fontSize: '0.96rem', fontWeight: 700 }}>
            <Bell size={16} color="#059669" /> Notification Preferences
          </h4>
          <div className="flex flex-col gap-2 text-sm">
            {[
              { key: 'remindersEnabled', label: 'Meal schedule reminders' },
              { key: 'skippedMealAlerts', label: 'Consecutive skipped-meal recovery alerts' },
              { key: 'emailNotifications', label: 'Weekly wellness summary notifications' },
            ].map((pref) => (
              <label key={pref.key} className="flex items-center gap-2" style={{ cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={form[pref.key]}
                  onChange={(e) => setForm({ ...form, [pref.key]: e.target.checked })}
                  style={{ accentColor: '#059669', width: 16, height: 16 }}
                />
                <span>{pref.label}</span>
              </label>
            ))}
          </div>

          <button type="submit" className="btn btn-primary mt-2" disabled={savingProfile}>
            {savingProfile ? <LoadingSpinner inline /> : <><Save size={16} /> Save Profile Settings</>}
          </button>
        </form>

        {/* Password Change */}
        <form className="card flex flex-col gap-4" onSubmit={handleChangePassword}>
          <div className="flex items-center justify-between">
            <h3 className="card-title flex items-center gap-2">
              <Lock size={19} color="#059669" /> Change Password
            </h3>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowPwd((v) => !v)}>
              {showPwd ? <><EyeOff size={14} /> Hide</> : <><Eye size={14} /> Show</>}
            </button>
          </div>
          <div className="form-group">
            <label className="form-label">Current Password</label>
            <input type={showPwd ? 'text' : 'password'} className="input" value={pwdForm.currentPassword} onChange={(e) => setPwdForm({ ...pwdForm, currentPassword: e.target.value })} required />
          </div>
          <div className="form-group">
            <label className="form-label">New Password (min 8 chars)</label>
            <input type={showPwd ? 'text' : 'password'} className="input" minLength={8} value={pwdForm.newPassword} onChange={(e) => setPwdForm({ ...pwdForm, newPassword: e.target.value })} required />
          </div>
          <div className="form-group">
            <label className="form-label">Confirm New Password</label>
            <input type={showPwd ? 'text' : 'password'} className="input" minLength={8} value={pwdForm.confirmPassword} onChange={(e) => setPwdForm({ ...pwdForm, confirmPassword: e.target.value })} required />
          </div>
          <button type="submit" className="btn btn-secondary" disabled={savingPwd}>
            {savingPwd ? <LoadingSpinner inline /> : 'Update Password'}
          </button>

          <div className="divider" style={{ margin: '4px 0' }} />

          <div className="flex items-center justify-between">
            <div>
              <div className="font-semibold text-sm">Appearance</div>
              <div className="text-xs text-muted">{isDark ? 'Dark mode is on' : 'Light mode is on'}</div>
            </div>
            <button type="button" className="btn btn-outline btn-sm" onClick={toggleTheme}>
              {isDark ? 'Switch to Light' : 'Switch to Dark'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
