"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { User, ShieldCheck, KeyRound, ExternalLink, Edit3, Check, Loader2, AlertCircle, Copy, Lock, ShieldAlert, Star, Calendar } from "lucide-react";
import { dashboard } from "@/i18n/dictionaries/dashboard";
import { getMemberSinceText } from "@/lib/time";

interface ProfileTabProps {
  userData: {
    id?: string;
    name: string;
    email: string;
    username?: string;
    phone: string;
    twoFactorEnabled?: boolean;
    memberDays?: number;
    createdAt?: Date | string | number;
    rating?: number;
    totalReviews?: number;
  };
  setUserData: React.Dispatch<React.SetStateAction<any>>;
  lang: string;
}

export default function ProfileTab({ userData, setUserData, lang }: ProfileTabProps) {
  const dict = dashboard[lang as keyof typeof dashboard]?.profile || dashboard.es.profile;
  const secDict = dict.security;

  const [subTab, setSubTab] = useState<"info" | "kyc" | "security">("info");
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; msg: string } | null>(null);

  // Formulario de datos personales
  const [formValues, setFormValues] = useState({
    name: userData.name || "",
    phone: userData.phone !== "Sin registrar" && userData.phone !== dict.notRegistered ? userData.phone : "",
  });

  // Cambio de contraseña
  const [passForm, setPassForm] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [passLoading, setPassLoading] = useState(false);
  const [passFeedback, setPassFeedback] = useState<{ type: "success" | "error"; msg: string } | null>(null);

  // Estado del 2FA
  const [is2FAEnabled, setIs2FAEnabled] = useState(!!userData.twoFactorEnabled);
  const [twoFactorSecret, setTwoFactorSecret] = useState<string | null>(null);
  const [qrCodeUrl, setQrCodeUrl] = useState<string | null>(null);
  const [otpToken, setOtpToken] = useState("");
  const [copiedSecret, setCopiedSecret] = useState(false);
  const [twoFactorLoading, setTwoFactorLoading] = useState(false);
  const [twoFactorFeedback, setTwoFactorFeedback] = useState<{ type: "success" | "error"; msg: string } | null>(null);

  const hasSubmittedRef = useRef(false);
  const realUsername = (userData.username || "").toLowerCase().trim();

  // Valores reales o fallback por defecto si es usuario nuevo
  const ratingReal = userData.rating ?? 0.0;
  const totalReviewsReal = userData.totalReviews ?? 0;

  // Cálculo de tiempo transcurrido (soporta createdAt exacto o memberDays como fallback)
  const memberSinceText = userData.createdAt
    ? getMemberSinceText(userData.createdAt, lang)
    : getMemberSinceText(
        new Date(Date.now() - (userData.memberDays ?? 0) * 24 * 60 * 60 * 1000),
        lang
      );

  useEffect(() => {
    setIs2FAEnabled(!!userData.twoFactorEnabled);
  }, [userData.twoFactorEnabled]);

  useEffect(() => {
    if (subTab === "security" && userData.id && !twoFactorSecret && !is2FAEnabled) {
      fetch2FASetup();
    }
  }, [subTab, userData.id, is2FAEnabled]);

  const fetch2FASetup = async () => {
    try {
      const res = await fetch("/api/user/security", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "setup-2fa", userId: userData.id }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setTwoFactorSecret(data.secret);
        setQrCodeUrl(data.qrCodeUrl);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleStartEdit = () => {
    setFormValues({
      name: userData.name || "",
      phone: userData.phone !== "Sin registrar" && userData.phone !== dict.notRegistered ? userData.phone : "",
    });
    setFeedback(null);
    setIsEditing(!isEditing);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userData.id) return;

    setLoading(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/user/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: userData.id,
          name: formValues.name,
          phone: formValues.phone,
        }),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        setUserData((prev: any) => ({
          ...prev,
          name: data.user.name,
          phone: data.user.phone,
        }));
        setFeedback({ type: "success", msg: dict.successSaved });
        setIsEditing(false);
      } else {
        setFeedback({ type: "error", msg: data.error || dict.errorSaving });
      }
    } catch (err: any) {
      setFeedback({ type: "error", msg: err.message || dict.errorSaving });
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassFeedback(null);

    if (passForm.newPassword !== passForm.confirmPassword) {
      setPassFeedback({ type: "error", msg: secDict.passwordsMismatch });
      return;
    }

    setPassLoading(true);

    try {
      const res = await fetch("/api/user/security", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "change-password",
          userId: userData.id,
          currentPassword: passForm.currentPassword,
          newPassword: passForm.newPassword,
        }),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        setPassFeedback({ type: "success", msg: secDict.passwordSuccess });
        setPassForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      } else {
        setPassFeedback({ type: "error", msg: data.error });
      }
    } catch (err: any) {
      setPassFeedback({ type: "error", msg: err.message });
    } finally {
      setPassLoading(false);
    }
  };

  const submitVerify2FA = async (tokenToVerify: string) => {
    if (twoFactorLoading) return;

    setTwoFactorLoading(true);
    setTwoFactorFeedback(null);

    try {
      const res = await fetch("/api/user/security", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "verify-2fa",
          userId: userData.id,
          token: tokenToVerify,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setIs2FAEnabled(true);
        setUserData((prev: any) => ({ ...prev, twoFactorEnabled: true }));
        setTwoFactorFeedback({ type: "success", msg: data.message });
        setOtpToken("");
        setTwoFactorSecret(null);
        setQrCodeUrl(null);
      } else {
        setTwoFactorFeedback({ type: "error", msg: data.error });
      }
    } catch (e: any) {
      setTwoFactorFeedback({ type: "error", msg: e.message });
    } finally {
      setTwoFactorLoading(false);
      hasSubmittedRef.current = false;
    }
  };

  const handleVerifyFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (otpToken.length === 6 && !hasSubmittedRef.current) {
      hasSubmittedRef.current = true;
      submitVerify2FA(otpToken);
    }
  };

  const handleOtpChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.replace(/\D/g, "").slice(0, 6);
    setOtpToken(val);

    if (val.length < 6) {
      hasSubmittedRef.current = false;
    }

    if (val.length === 6 && !hasSubmittedRef.current && !twoFactorLoading) {
      hasSubmittedRef.current = true;
      submitVerify2FA(val);
    }
  };

  const handleDisable2FA = async () => {
    setTwoFactorLoading(true);
    setTwoFactorFeedback(null);

    try {
      const res = await fetch("/api/user/security", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "disable-2fa",
          userId: userData.id,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setIs2FAEnabled(false);
        setUserData((prev: any) => ({ ...prev, twoFactorEnabled: false }));
        setTwoFactorSecret(null);
        setQrCodeUrl(null);
        setOtpToken("");
        hasSubmittedRef.current = false;
        setTwoFactorFeedback({ type: "success", msg: data.message });
        fetch2FASetup();
      } else {
        setTwoFactorFeedback({ type: "error", msg: data.error });
      }
    } catch (e: any) {
      setTwoFactorFeedback({ type: "error", msg: e.message });
    } finally {
      setTwoFactorLoading(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedSecret(true);
    setTimeout(() => setCopiedSecret(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Header Perfil con DATOS REALES */}
      <div className="bg-gray-900/60 border border-gray-800 p-6 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4 backdrop-blur shadow-2xl">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 bg-emerald-950 text-emerald-400 border border-emerald-500/40 rounded-2xl flex items-center justify-center font-bold text-xl shadow-lg shadow-emerald-500/10">
            {userData.name ? userData.name.charAt(0).toUpperCase() : "U"}
          </div>
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              {userData.name}
              {realUsername && (
                <span className="text-xs font-mono text-emerald-400 bg-gray-950 px-2.5 py-0.5 rounded-lg border border-gray-800">
                  @{realUsername}
                </span>
              )}
            </h2>
            <p className="text-xs text-gray-400">{userData.email}</p>

            <div className="flex flex-wrap items-center gap-3 mt-1.5 text-[11px]">
              <span className="text-amber-400 font-semibold flex items-center gap-1 bg-amber-500/10 px-2 py-0.5 rounded-md border border-amber-500/20">
                <Star className="w-3 h-3 fill-amber-400" />
                {ratingReal > 0 ? `${ratingReal.toFixed(1)} (${totalReviewsReal} ${totalReviewsReal === 1 ? "reseña" : "reseñas"})` : "Sin valoraciones"}
              </span>

              <span className="text-gray-400 font-medium flex items-center gap-1 bg-gray-950 px-2 py-0.5 rounded-md border border-gray-800">
                <Calendar className="w-3 h-3 text-emerald-400" />
                {memberSinceText}
              </span>
            </div>
          </div>
        </div>

        {realUsername ? (
          <Link
            href={`/${lang}/u/${realUsername}`}
            target="_blank"
            className="w-full sm:w-auto bg-emerald-500 hover:bg-emerald-400 text-gray-950 px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20"
          >
            <ExternalLink className="w-4 h-4" /> {dict.viewPublicProfile}
          </Link>
        ) : (
          <span className="text-xs text-gray-500 bg-gray-950 px-3 py-2 rounded-xl border border-gray-800">
            {dict.loadingUsername}
          </span>
        )}
      </div>

      {/* Navegación Sub-tabs */}
      <div className="flex bg-gray-900/60 p-1.5 rounded-xl border border-gray-800 gap-1 overflow-x-auto text-xs backdrop-blur">
        {[
          { key: "info", label: dict.tabs.info, icon: User },
          { key: "security", label: dict.tabs.security, icon: KeyRound },
          { key: "kyc", label: dict.tabs.kyc, icon: ShieldCheck },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              onClick={() => setSubTab(t.key as any)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition font-semibold ${
                subTab === t.key
                  ? "bg-gray-800 text-white shadow border border-gray-700"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${subTab === t.key ? "text-emerald-400" : "text-gray-400"}`} />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Datos Personales */}
      {subTab === "info" && (
        <div className="bg-gray-900/60 border border-gray-800 p-6 rounded-2xl shadow-xl space-y-4 backdrop-blur">
          {feedback && (
            <div
              className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
                feedback.type === "success"
                  ? "bg-emerald-950/60 border-emerald-800 text-emerald-400"
                  : "bg-red-950/60 border-red-800 text-red-400"
              }`}
            >
              {feedback.type === "success" ? <Check className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
              <span>{feedback.msg}</span>
            </div>
          )}

          <div className="flex justify-between items-center border-b border-gray-800 pb-3">
            <h3 className="text-sm font-bold text-gray-200">{dict.accountInfo}</h3>
            <button
              onClick={handleStartEdit}
              className="text-xs text-emerald-400 hover:text-emerald-300 font-semibold flex items-center gap-1 transition"
            >
              <Edit3 className="w-3.5 h-3.5" />
              {isEditing ? dict.cancel : dict.editData}
            </button>
          </div>

          {!isEditing ? (
            <div className="space-y-3 text-xs">
              <div className="flex justify-between bg-gray-950/80 p-3.5 rounded-xl border border-gray-800">
                <span className="text-gray-400">{dict.registeredUser}:</span>
                <span className="text-emerald-400 font-mono font-bold">@{realUsername}</span>
              </div>
              <div className="flex justify-between bg-gray-950/80 p-3.5 rounded-xl border border-gray-800">
                <span className="text-gray-400">{dict.fullName}:</span>
                <span className="text-white font-medium">{userData.name}</span>
              </div>
              <div className="flex justify-between bg-gray-950/80 p-3.5 rounded-xl border border-gray-800">
                <span className="text-gray-400">{dict.email}:</span>
                <span className="text-white font-medium">{userData.email}</span>
              </div>
              <div className="flex justify-between bg-gray-950/80 p-3.5 rounded-xl border border-gray-800">
                <span className="text-gray-400">{dict.phone}:</span>
                <span className="text-white font-medium">{userData.phone || dict.notRegistered}</span>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSaveProfile} className="space-y-3 text-xs">
              <div>
                <label className="block text-gray-400 mb-1 font-semibold">{dict.fullName}</label>
                <input
                  type="text"
                  required
                  value={formValues.name}
                  onChange={(e) => setFormValues({ ...formValues, name: e.target.value })}
                  className="w-full bg-gray-950 border border-gray-800 p-2.5 rounded-xl text-white focus:border-emerald-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-gray-400 mb-1 font-semibold">{dict.phone}</label>
                <input
                  type="text"
                  value={formValues.phone}
                  onChange={(e) => setFormValues({ ...formValues, phone: e.target.value })}
                  placeholder="+1 234 567 8900"
                  className="w-full bg-gray-950 border border-gray-800 p-2.5 rounded-xl text-white focus:border-emerald-500 outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-gray-950 font-bold py-2.5 rounded-xl transition flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> {dict.saving}
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4" /> {dict.saveChanges}
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      )}

      {/* Seguridad y Clave */}
      {subTab === "security" && (
        <div className="space-y-6 text-xs">
          {/* Cambio de Contraseña */}
          <div className="bg-gray-900/60 border border-gray-800 p-6 rounded-2xl shadow-xl space-y-4 backdrop-blur">
            <h3 className="text-sm font-bold text-gray-200 flex items-center gap-2 border-b border-gray-800 pb-3">
              <Lock className="w-4 h-4 text-emerald-400" />
              {secDict.changePasswordTitle}
            </h3>

            {passFeedback && (
              <div
                className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
                  passFeedback.type === "success"
                    ? "bg-emerald-950/60 border-emerald-800 text-emerald-400"
                    : "bg-red-950/60 border-red-800 text-red-400"
                }`}
              >
                {passFeedback.type === "success" ? (
                  <Check className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                )}
                <span>{passFeedback.msg}</span>
              </div>
            )}

            <form onSubmit={handleChangePassword} className="space-y-3">
              <div>
                <label className="block text-gray-400 mb-1 font-semibold">{secDict.currentPassword}</label>
                <input
                  type="password"
                  required
                  value={passForm.currentPassword}
                  onChange={(e) => setPassForm({ ...passForm, currentPassword: e.target.value })}
                  className="w-full bg-gray-950 border border-gray-800 p-2.5 rounded-xl text-white focus:border-emerald-500 outline-none"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-gray-400 mb-1 font-semibold">{secDict.newPassword}</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={passForm.newPassword}
                    onChange={(e) => setPassForm({ ...passForm, newPassword: e.target.value })}
                    className="w-full bg-gray-950 border border-gray-800 p-2.5 rounded-xl text-white focus:border-emerald-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-gray-400 mb-1 font-semibold">{secDict.confirmPassword}</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={passForm.confirmPassword}
                    onChange={(e) => setPassForm({ ...passForm, confirmPassword: e.target.value })}
                    className="w-full bg-gray-950 border border-gray-800 p-2.5 rounded-xl text-white focus:border-emerald-500 outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={passLoading}
                className="w-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-gray-950 font-bold py-2.5 rounded-xl transition flex items-center justify-center gap-2 mt-2"
              >
                {passLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> {secDict.updating}
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4" /> {secDict.updatePasswordBtn}
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Autenticación de Dos Factores (2FA) */}
          <div className="bg-gray-900/60 border border-gray-800 p-6 rounded-2xl shadow-xl space-y-4 backdrop-blur">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-800 pb-3">
              <div>
                <h3 className="text-sm font-bold text-gray-200 flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-emerald-400" />
                  {secDict.twoFactorTitle}
                </h3>
                <p className="text-gray-400 text-[11px] mt-0.5">{secDict.twoFactorDesc}</p>
              </div>

              {is2FAEnabled && (
                <button
                  onClick={handleDisable2FA}
                  disabled={twoFactorLoading}
                  className="px-4 py-2 bg-red-500/20 text-red-400 border border-red-500/30 hover:bg-red-500/30 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 shrink-0"
                >
                  {twoFactorLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : secDict.disable2FA}
                </button>
              )}
            </div>

            {twoFactorFeedback && (
              <div
                className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
                  twoFactorFeedback.type === "success"
                    ? "bg-emerald-950/60 border-emerald-800 text-emerald-400"
                    : "bg-red-950/60 border-red-800 text-red-400"
                }`}
              >
                {twoFactorFeedback.type === "success" ? (
                  <Check className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                )}
                <span>{twoFactorFeedback.msg}</span>
              </div>
            )}

            <div className="flex items-center gap-2">
              <span className="text-gray-400 font-medium">Estado:</span>
              <span
                className={`px-2.5 py-0.5 rounded-lg text-[11px] font-bold border ${
                  is2FAEnabled
                    ? "bg-emerald-950 text-emerald-400 border-emerald-800"
                    : "bg-gray-950 text-gray-400 border-gray-800"
                }`}
              >
                {is2FAEnabled ? secDict.statusEnabled : secDict.statusDisabled}
              </span>
            </div>

            {/* Configuración cuando el 2FA AÚN NO está activado */}
            {!is2FAEnabled && qrCodeUrl && twoFactorSecret && (
              <div className="space-y-4 pt-2">
                <div className="bg-gray-950/80 p-4 rounded-xl border border-gray-800 flex flex-col sm:flex-row items-center gap-6">
                  <div className="bg-white p-2 rounded-xl shadow-lg shrink-0">
                    <img src={qrCodeUrl} alt="2FA QR Code" className="w-32 h-32" />
                  </div>
                  <div className="space-y-2 w-full">
                    <p className="text-gray-300 font-semibold">{secDict.scanQr}</p>
                    <p className="text-gray-400 text-[11px]">{secDict.manualSecret}</p>

                    <div className="flex items-center gap-2 bg-gray-900 p-2.5 rounded-xl border border-gray-800">
                      <span className="font-mono text-emerald-400 font-bold tracking-wider text-xs break-all">
                        {twoFactorSecret}
                      </span>
                      <button
                        onClick={() => copyToClipboard(twoFactorSecret)}
                        className="ml-auto bg-gray-800 hover:bg-gray-700 text-gray-200 p-1.5 rounded-lg transition flex items-center gap-1 shrink-0 text-[11px]"
                      >
                        {copiedSecret ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedSecret ? secDict.copied : secDict.copySecret}</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Formulario de Confirmación con Código de 6 Dígitos */}
                <form onSubmit={handleVerifyFormSubmit} className="bg-gray-950/80 p-4 rounded-xl border border-gray-800 space-y-3">
                  <label className="block text-gray-300 font-semibold">
                    Paso 2: Ingresa el código de 6 dígitos de tu aplicación:
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      maxLength={6}
                      required
                      placeholder="123456"
                      value={otpToken}
                      onChange={handleOtpChange}
                      className="w-full bg-gray-900 border border-gray-800 p-2.5 rounded-xl text-center text-lg tracking-widest font-mono text-emerald-400 focus:border-emerald-500 outline-none"
                    />
                    <button
                      type="submit"
                      disabled={twoFactorLoading || otpToken.length !== 6}
                      className="bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-gray-950 font-bold px-6 py-2.5 rounded-xl transition flex items-center gap-2 shrink-0"
                    >
                      {twoFactorLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Confirmar y Activar"}
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>
      )}

      {/* KYC */}
      {subTab === "kyc" && (
        <div className="bg-gray-900/60 border border-gray-800 p-6 rounded-2xl shadow-xl space-y-3 text-xs backdrop-blur">
          <h3 className="text-sm font-bold text-gray-200">{dict.kycTitle}</h3>
          <p className="text-gray-400">{dict.kycDesc}</p>
        </div>
      )}
    </div>
  );
}
