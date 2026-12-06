import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
    User,
    Mail,
    Phone,
    Shield,
    Key,
    Save,
    RefreshCw,
    Camera,
    Trash2,
    Eye,
    EyeOff,
    Sparkles,
    Copy,
    Check,
    CheckCircle2,
    AlertCircle,
    Calendar,
    Clock,
    Lock,
} from 'lucide-react';
import profileService from '../../../api/profileService';
import type { UserProfileDto } from '../../../api/profileService';
import { getApiErrorMessage, resolveAssetUrl } from '../../../api/client';
import { validateFullName } from '../../../utils/nameValidation';
import { generateStrongPassword } from '../../../utils/passwordGenerator';
import { PROFILE_UPDATED_EVENT } from '../../../pages/ProfilePage';
import { useLanguage, useT } from '../../../i18n';

const AVATAR_MAX_BYTES = 2 * 1024 * 1024;
const AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

function syncStoredUser(patch: { fullName?: string; phone?: string; avatarUrl?: string | null }) {
    try {
        const stored = localStorage.getItem('smartlocker_user');
        if (!stored) return;
        const parsed = JSON.parse(stored);
        Object.assign(parsed, patch);
        if (patch.avatarUrl === null) delete parsed.avatarUrl;
        localStorage.setItem('smartlocker_user', JSON.stringify(parsed));
        window.dispatchEvent(new Event(PROFILE_UPDATED_EVENT));
    } catch {
        // Ignore storage errors
    }
}

interface AdminProfileViewProps {
    onShowToast?: (message: string, type?: 'success' | 'error') => void;
}

export default function AdminProfileView({ onShowToast }: AdminProfileViewProps) {
    const t = useT();
    const { lang } = useLanguage();

    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [profile, setProfile] = useState<UserProfileDto | null>(null);

    // Personal info form state
    const [fullName, setFullName] = useState('');
    const [phone, setPhone] = useState('');
    const [updatingProfile, setUpdatingProfile] = useState(false);
    const [profileSuccess, setProfileSuccess] = useState('');
    const [profileError, setProfileError] = useState('');

    // Avatar upload state
    const [uploadingAvatar, setUploadingAvatar] = useState(false);
    const avatarInputRef = useRef<HTMLInputElement>(null);

    // Password form state
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showCurrentPassword, setShowCurrentPassword] = useState(false);
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [copiedPassword, setCopiedPassword] = useState(false);
    const [changingPassword, setChangingPassword] = useState(false);
    const [pwdSuccess, setPwdSuccess] = useState('');
    const [pwdError, setPwdError] = useState('');

    const formatDateTime = useCallback(
        (iso?: string) => {
            if (!iso) return '--';
            try {
                return new Intl.DateTimeFormat(lang === 'EN' ? 'en-US' : 'vi-VN', {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                    timeZone: 'Asia/Ho_Chi_Minh',
                }).format(new Date(iso));
            } catch {
                return iso;
            }
        },
        [lang]
    );

    const tRef = useRef(t);
    useEffect(() => {
        tRef.current = t;
    }, [t]);

    const loadProfile = useCallback(async (isSilent = false) => {
        if (!isSilent) setLoading(true);
        else setRefreshing(true);
        setProfileError('');

        try {
            const res = await profileService.getProfile();
            if (res.success && res.data) {
                setProfile(res.data);
                setFullName(res.data.fullName || '');
                setPhone(res.data.phone || '');
                syncStoredUser({
                    fullName: res.data.fullName,
                    phone: res.data.phone,
                    avatarUrl: res.data.avatarUrl ?? null,
                });
            } else {
                setProfileError(res.message || tRef.current('Không thể tải thông tin từ máy chủ. Vui lòng thử lại sau.'));
            }
        } catch (err) {
            setProfileError(getApiErrorMessage(err, tRef.current('Không thể tải thông tin từ máy chủ. Vui lòng thử lại sau.')));
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        void loadProfile();
    }, [loadProfile]);

    const handleAvatarFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file) return;

        setProfileSuccess('');
        setProfileError('');

        if (!AVATAR_TYPES.includes(file.type)) {
            setProfileError(t('Chỉ chấp nhận ảnh JPEG, PNG hoặc WebP.'));
            return;
        }
        if (file.size > AVATAR_MAX_BYTES) {
            setProfileError(t('Ảnh quá lớn. Vui lòng chọn ảnh dưới 2 MB.'));
            return;
        }

        setUploadingAvatar(true);
        try {
            const res = await profileService.uploadAvatar(file);
            if (res.success && res.data) {
                setProfile(res.data);
                syncStoredUser({ avatarUrl: res.data.avatarUrl ?? null });
                const msg = t('Đã cập nhật ảnh đại diện.');
                setProfileSuccess(msg);
                onShowToast?.(msg, 'success');
            } else {
                setProfileError(res.message || t('Không tải được ảnh lên.'));
            }
        } catch (err) {
            setProfileError(getApiErrorMessage(err, t('Không tải được ảnh lên. Vui lòng thử lại.')));
        } finally {
            setUploadingAvatar(false);
        }
    };

    const handleRemoveAvatar = async () => {
        setProfileSuccess('');
        setProfileError('');
        setUploadingAvatar(true);
        try {
            const res = await profileService.deleteAvatar();
            if (res.success && res.data) {
                setProfile(res.data);
                syncStoredUser({ avatarUrl: null });
                const msg = t('Đã xóa ảnh đại diện.');
                setProfileSuccess(msg);
                onShowToast?.(msg, 'success');
            } else {
                setProfileError(res.message || t('Không xóa được ảnh.'));
            }
        } catch (err) {
            setProfileError(getApiErrorMessage(err, t('Không xóa được ảnh. Vui lòng thử lại.')));
        } finally {
            setUploadingAvatar(false);
        }
    };

    const handleUpdateProfile = async (e: React.FormEvent) => {
        e.preventDefault();
        setProfileSuccess('');
        setProfileError('');

        const nameCheck = validateFullName(fullName);
        if (!nameCheck.isValid) {
            setProfileError(t(nameCheck.errorKey!));
            return;
        }
        setFullName(nameCheck.normalized);

        if (!phone.trim()) {
            setProfileError(t('Vui lòng nhập số điện thoại.'));
            return;
        }

        setUpdatingProfile(true);
        try {
            const res = await profileService.updateProfile({
                fullName: nameCheck.normalized,
                phone: phone.trim(),
            });
            if (res.success && res.data) {
                setProfile(res.data);
                syncStoredUser({ fullName: res.data.fullName, phone: res.data.phone });
                const msg = t('Cập nhật thông tin cá nhân thành công!');
                setProfileSuccess(msg);
                onShowToast?.(msg, 'success');
            } else {
                setProfileError(res.message || t('Cập nhật thất bại.'));
            }
        } catch (err) {
            setProfileError(getApiErrorMessage(err, t('Lỗi kết nối khi cập nhật thông tin.')));
        } finally {
            setUpdatingProfile(false);
        }
    };

    const handleSuggestPassword = () => {
        const suggested = generateStrongPassword(16);
        setNewPassword(suggested);
        setConfirmPassword(suggested);
        setShowNewPassword(true);
        setCopiedPassword(false);
    };

    const handleCopyPassword = async () => {
        if (!newPassword) return;
        try {
            await navigator.clipboard.writeText(newPassword);
            setCopiedPassword(true);
            setTimeout(() => setCopiedPassword(false), 2000);
        } catch {
            // Clipboard may be unavailable
        }
    };

    const handleChangePassword = async (e: React.FormEvent) => {
        e.preventDefault();
        setPwdSuccess('');
        setPwdError('');

        if (profile?.hasPassword && !currentPassword) {
            setPwdError(t('Vui lòng nhập mật khẩu hiện tại.'));
            return;
        }
        if (newPassword.length < 6) {
            setPwdError(t('Mật khẩu mới phải có tối thiểu 6 ký tự.'));
            return;
        }
        if (newPassword !== confirmPassword) {
            setPwdError(t('Mật khẩu xác nhận không khớp.'));
            return;
        }

        setChangingPassword(true);
        try {
            const res = await profileService.changePassword({
                currentPassword: profile?.hasPassword ? currentPassword : undefined,
                newPassword,
                confirmPassword,
            });
            if (res.success) {
                const msg = t('Đổi mật khẩu thành công!');
                setPwdSuccess(msg);
                onShowToast?.(msg, 'success');
                setCurrentPassword('');
                setNewPassword('');
                setConfirmPassword('');
                void loadProfile(true);
            } else {
                setPwdError(res.message || t('Đổi mật khẩu thất bại.'));
            }
        } catch (err) {
            setPwdError(getApiErrorMessage(err, t('Đổi mật khẩu thất bại.')));
        } finally {
            setChangingPassword(false);
        }
    };

    const roleLower = (profile?.role || '').trim().toLowerCase();
    const isAdmin = roleLower === 'admin';
    const isStaff = roleLower === 'staff';
    const avatarSrc = resolveAssetUrl(profile?.avatarUrl);
    const initials = (profile?.fullName || 'A').trim().charAt(0).toUpperCase();

    return (
        <section className="space-y-5 select-text" aria-labelledby="admin-profile-title">
            {/* Top Banner Header */}
            <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                    <span className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200/80 text-blue-600 flex items-center justify-center shrink-0">
                        <User className="w-5 h-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                        <h1 id="admin-profile-title" className="text-lg font-extrabold text-slate-900 tracking-tight">
                            {t('Hồ sơ Quản trị')}
                        </h1>
                        <p className="text-xs text-slate-500 mt-0.5">
                            {t('Quản lý thông tin cá nhân, ảnh đại diện và bảo mật tài khoản quản trị.')}
                        </p>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={() => void loadProfile(true)}
                    disabled={loading || refreshing}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition cursor-pointer disabled:opacity-50"
                >
                    <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
                    <span>{t('Làm mới')}</span>
                </button>
            </div>

            {loading ? (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                    <div className="lg:col-span-4 h-80 rounded-2xl bg-white border border-slate-200/80 animate-pulse" />
                    <div className="lg:col-span-8 space-y-5">
                        <div className="h-64 rounded-2xl bg-white border border-slate-200/80 animate-pulse" />
                        <div className="h-64 rounded-2xl bg-white border border-slate-200/80 animate-pulse" />
                    </div>
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                    {/* Left Column: Avatar & Account Summary */}
                    <div className="lg:col-span-4 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs space-y-5">
                        <div className="flex flex-col items-center text-center">
                            <div className="relative">
                                {avatarSrc ? (
                                    <img
                                        src={avatarSrc}
                                        alt={profile?.fullName || t('Ảnh đại diện')}
                                        className="w-24 h-24 rounded-full object-cover border-2 border-blue-200 shadow-sm"
                                    />
                                ) : (
                                    <div className="w-24 h-24 rounded-full bg-blue-100 text-blue-700 border-2 border-blue-200 flex items-center justify-center text-3xl font-extrabold shadow-sm">
                                        {initials}
                                    </div>
                                )}
                                <button
                                    type="button"
                                    disabled={uploadingAvatar}
                                    onClick={() => avatarInputRef.current?.click()}
                                    title={t('Đổi ảnh đại diện')}
                                    aria-label={t('Đổi ảnh đại diện')}
                                    className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-blue-600 hover:bg-blue-700 text-white border-2 border-white flex items-center justify-center shadow-sm transition cursor-pointer disabled:opacity-60"
                                >
                                    <Camera className="w-4 h-4" aria-hidden="true" />
                                </button>
                                <input
                                    ref={avatarInputRef}
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    onChange={handleAvatarFile}
                                    className="hidden"
                                />
                            </div>

                            <h2 className="mt-3 text-base font-extrabold text-slate-900">
                                {profile?.fullName || t('Người dùng Quản trị')}
                            </h2>
                            <p className="text-xs text-slate-500 break-all mt-0.5">{profile?.email || '--'}</p>

                            <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                                <span
                                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-extrabold uppercase ${
                                        isAdmin
                                            ? 'bg-purple-100 text-purple-700 border border-purple-200'
                                            : isStaff
                                            ? 'bg-teal-100 text-teal-700 border border-teal-200'
                                            : 'bg-slate-100 text-slate-700 border border-slate-200'
                                    }`}
                                >
                                    <Shield className="w-3 h-3" aria-hidden="true" />
                                    {isAdmin ? t('Quản trị') : isStaff ? t('Nhân viên') : profile?.role || t('Nhân viên')}
                                </span>
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                    {!profile?.status || profile.status.toUpperCase() === 'ACTIVE'
                                        ? t('Đang hoạt động')
                                        : profile.status}
                                </span>
                            </div>

                            <div className="mt-4 flex items-center gap-2">
                                <button
                                    type="button"
                                    disabled={uploadingAvatar}
                                    onClick={() => avatarInputRef.current?.click()}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition cursor-pointer disabled:opacity-50"
                                >
                                    <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>{uploadingAvatar ? t('Đang tải lên...') : t('Đổi ảnh đại diện')}</span>
                                </button>
                                {avatarSrc && (
                                    <button
                                        type="button"
                                        disabled={uploadingAvatar}
                                        onClick={() => void handleRemoveAvatar()}
                                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-xs font-semibold text-rose-700 transition cursor-pointer disabled:opacity-50"
                                        title={t('Xóa ảnh')}
                                    >
                                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                    </button>
                                )}
                            </div>
                        </div>

                        <div className="border-t border-slate-100 pt-4 space-y-2.5 text-xs">
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-slate-500 flex items-center gap-1.5">
                                    <Phone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                    {t('Số điện thoại')}
                                </span>
                                <span className="font-semibold text-slate-800">{profile?.phone || '--'}</span>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-slate-500 flex items-center gap-1.5">
                                    <Calendar className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                    {t('Ngày tạo')}
                                </span>
                                <span className="font-semibold text-slate-800">{formatDateTime(profile?.createdAt)}</span>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-slate-500 flex items-center gap-1.5">
                                    <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                    {t('Cập nhật gần nhất')}
                                </span>
                                <span className="font-semibold text-slate-800">{formatDateTime(profile?.updatedAt)}</span>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-slate-500 flex items-center gap-1.5">
                                    <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                    {t('Mật khẩu')}
                                </span>
                                <span className="font-semibold text-emerald-700">
                                    {profile?.hasPassword ? t('Đã thiết lập') : t('Chưa thiết lập')}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Right Column: Personal Info Form + Change Password Form */}
                    <div className="lg:col-span-8 space-y-5">
                        {/* Personal Information Card */}
                        <form
                            onSubmit={handleUpdateProfile}
                            className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs space-y-4"
                        >
                            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
                                <User className="w-4 h-4 text-blue-600" aria-hidden="true" />
                                <h2 className="text-sm font-extrabold text-slate-900">{t('Thông tin cá nhân')}</h2>
                            </div>

                            {profileError && (
                                <div role="alert" className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
                                    <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                                    <span>{profileError}</span>
                                </div>
                            )}
                            {profileSuccess && (
                                <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-700">
                                    <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                                    <span>{profileSuccess}</span>
                                </div>
                            )}

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label htmlFor="admin-profile-email" className="block text-xs font-bold text-slate-700 mb-1.5">
                                        {t('Email đăng nhập')}
                                    </label>
                                    <div className="relative">
                                        <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                                        <input
                                            id="admin-profile-email"
                                            type="email"
                                            value={profile?.email || ''}
                                            disabled
                                            className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-500 cursor-not-allowed"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label htmlFor="admin-profile-role" className="block text-xs font-bold text-slate-700 mb-1.5">
                                        {t('Vai trò hệ thống')}
                                    </label>
                                    <div className="relative">
                                        <Shield className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                                        <input
                                            id="admin-profile-role"
                                            type="text"
                                            value={isAdmin ? t('Quản trị') : isStaff ? t('Nhân viên') : profile?.role || ''}
                                            disabled
                                            className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-500 cursor-not-allowed"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label htmlFor="admin-profile-fullname" className="block text-xs font-bold text-slate-700 mb-1.5">
                                        {t('Họ và tên')} <span className="text-rose-500">*</span>
                                    </label>
                                    <input
                                        id="admin-profile-fullname"
                                        type="text"
                                        value={fullName}
                                        onChange={(e) => setFullName(e.target.value)}
                                        placeholder={t('Nhập họ và tên')}
                                        className="w-full h-10 px-3.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                                    />
                                </div>

                                <div>
                                    <label htmlFor="admin-profile-phone" className="block text-xs font-bold text-slate-700 mb-1.5">
                                        {t('Số điện thoại')} <span className="text-rose-500">*</span>
                                    </label>
                                    <input
                                        id="admin-profile-phone"
                                        type="tel"
                                        value={phone}
                                        onChange={(e) => setPhone(e.target.value)}
                                        placeholder="0901234567"
                                        className="w-full h-10 px-3.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                                    />
                                </div>
                            </div>

                            <div className="flex justify-end pt-1">
                                <button
                                    type="submit"
                                    disabled={updatingProfile}
                                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm shadow-blue-500/20 transition cursor-pointer disabled:opacity-60"
                                >
                                    <Save className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>{updatingProfile ? t('Đang lưu…') : t('Lưu thay đổi')}</span>
                                </button>
                            </div>
                        </form>

                        {/* Change Password Card */}
                        <form
                            onSubmit={handleChangePassword}
                            className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs space-y-4"
                        >
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                                <div className="flex items-center gap-2.5">
                                    <Key className="w-4 h-4 text-indigo-600" aria-hidden="true" />
                                    <div>
                                        <h2 className="text-sm font-extrabold text-slate-900">{t('Đổi mật khẩu')}</h2>
                                        <p className="text-xs text-slate-500">
                                            {t('Cập nhật mật khẩu định kỳ để bảo vệ tài khoản an toàn')}
                                        </p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <button
                                        type="button"
                                        onClick={handleSuggestPassword}
                                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-xs font-semibold text-indigo-700 transition cursor-pointer"
                                    >
                                        <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                                        <span>{t('Gợi ý mật khẩu mạnh')}</span>
                                    </button>
                                    {newPassword && (
                                        <button
                                            type="button"
                                            onClick={() => void handleCopyPassword()}
                                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition cursor-pointer"
                                        >
                                            {copiedPassword ? (
                                                <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                                            ) : (
                                                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                                            )}
                                            <span>{copiedPassword ? t('Đã chép') : t('Sao chép')}</span>
                                        </button>
                                    )}
                                </div>
                            </div>

                            {pwdError && (
                                <div role="alert" className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
                                    <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                                    <span>{pwdError}</span>
                                </div>
                            )}
                            {pwdSuccess && (
                                <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-700">
                                    <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                                    <span>{pwdSuccess}</span>
                                </div>
                            )}

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                {profile?.hasPassword && (
                                    <div className="sm:col-span-2">
                                        <label htmlFor="admin-current-password" className="block text-xs font-bold text-slate-700 mb-1.5">
                                            {t('Mật khẩu hiện tại')} <span className="text-rose-500">*</span>
                                        </label>
                                        <div className="relative">
                                            <input
                                                id="admin-current-password"
                                                type={showCurrentPassword ? 'text' : 'password'}
                                                value={currentPassword}
                                                onChange={(e) => setCurrentPassword(e.target.value)}
                                                autoComplete="current-password"
                                                placeholder="••••••••"
                                                className="w-full h-10 pl-3.5 pr-10 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowCurrentPassword((v) => !v)}
                                                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                                                aria-label={showCurrentPassword ? t('Ẩn mật khẩu') : t('Hiển thị mật khẩu')}
                                            >
                                                {showCurrentPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                            </button>
                                        </div>
                                    </div>
                                )}

                                <div>
                                    <label htmlFor="admin-new-password" className="block text-xs font-bold text-slate-700 mb-1.5">
                                        {t('Mật khẩu mới')} <span className="text-rose-500">*</span>
                                    </label>
                                    <div className="relative">
                                        <input
                                            id="admin-new-password"
                                            type={showNewPassword ? 'text' : 'password'}
                                            value={newPassword}
                                            onChange={(e) => setNewPassword(e.target.value)}
                                            autoComplete="new-password"
                                            placeholder="••••••••"
                                            className="w-full h-10 pl-3.5 pr-10 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowNewPassword((v) => !v)}
                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                                            aria-label={showNewPassword ? t('Ẩn mật khẩu') : t('Hiển thị mật khẩu')}
                                        >
                                            {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                        </button>
                                    </div>
                                </div>

                                <div>
                                    <label htmlFor="admin-confirm-password" className="block text-xs font-bold text-slate-700 mb-1.5">
                                        {t('Xác nhận mật khẩu mới')} <span className="text-rose-500">*</span>
                                    </label>
                                    <input
                                        id="admin-confirm-password"
                                        type={showNewPassword ? 'text' : 'password'}
                                        value={confirmPassword}
                                        onChange={(e) => setConfirmPassword(e.target.value)}
                                        autoComplete="new-password"
                                        placeholder="••••••••"
                                        className="w-full h-10 px-3.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                                    />
                                </div>
                            </div>

                            <div className="flex justify-end pt-1">
                                <button
                                    type="submit"
                                    disabled={changingPassword}
                                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-sm transition cursor-pointer disabled:opacity-60"
                                >
                                    <Key className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>{changingPassword ? t('Đang lưu…') : t('Cập nhật mật khẩu')}</span>
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </section>
    );
}
