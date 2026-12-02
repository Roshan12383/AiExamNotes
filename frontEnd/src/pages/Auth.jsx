import { useCallback, useEffect, useState } from "react";
import {
    browserPopupRedirectResolver,
    getRedirectResult,
    signInWithPopup,
    signInWithRedirect
} from "firebase/auth";
import { motion } from "motion/react";
import { FcGoogle } from "react-icons/fc";
import { auth, provider } from "../../utils/firebase.js";
import axios from "axios";
import { serverUrl } from "../App.jsx";
import { useDispatch } from "react-redux";
import { setUserData } from "../redux/userSlice.js";

function getFriendlyAuthError(error) {
    const code = error?.code;
    switch (code) {
        case "auth/popup-blocked":
            return "Popup was blocked by your browser. Allow popups or use redirect sign-in below.";
        case "auth/popup-closed-by-user":
            return "Google sign-in popup was closed before completing login.";
        case "auth/cancelled-popup-request":
            return "Sign-in request was cancelled. Please try again.";
        case "auth/unauthorized-domain":
            return `Domain "${window.location.hostname}" is not authorized in Firebase Console -> Authentication -> Settings -> Authorized domains.`;
        case "auth/operation-not-allowed":
            return "Google sign-in is disabled in Firebase Console -> Authentication -> Sign-in method.";
        case "auth/invalid-api-key":
        case "auth/api-key-not-valid":
            return "Invalid Firebase API key. Check VITE_FIREBASE_APIKEY in frontEnd/.env.";
        case "auth/network-request-failed":
            return "Network error while contacting Google/Firebase. Check your internet connection.";
        default:
            if (error?.code === "ERR_NETWORK") {
                return `Cannot reach backend server (${serverUrl}). Make sure the backend server is running.`;
            }
            return (
                error?.response?.data?.message ||
                error?.message ||
                "Google login failed. Check browser console for details."
            );
    }
}

function Auth() {
    const dispatch = useDispatch();
    const [loading, setLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");
    const [showRedirectFallback, setShowRedirectFallback] = useState(false);

    const syncUserWithBackend = useCallback(async (firebaseUser) => {
        const name =
            firebaseUser.displayName ||
            firebaseUser.email?.split("@")[0] ||
            "User";
        const email = firebaseUser.email;
        const result = await axios.post(
            serverUrl + "/api/auth/google",
            { name, email },
            { withCredentials: true }
        );
        dispatch(setUserData(result.data));
    }, [dispatch]);

    useEffect(() => {
        let isMounted = true;
        getRedirectResult(auth, browserPopupRedirectResolver)
            .then(async (response) => {
                if (response?.user && isMounted) {
                    setLoading(true);
                    await syncUserWithBackend(response.user);
                }
            })
            .catch((error) => {
                console.error("Google redirect auth error:", error);
                if (isMounted) {
                    setErrorMsg(getFriendlyAuthError(error));
                    setShowRedirectFallback(Boolean(error?.code?.startsWith("auth/")));
                }
            })
            .finally(() => {
                if (isMounted) {
                    setLoading(false);
                }
            });

        return () => {
            isMounted = false;
        };
    }, [syncUserWithBackend]);

    const handleGoogleRedirect = async () => {
        setErrorMsg("");
        setShowRedirectFallback(false);
        setLoading(true);
        try {
            await signInWithRedirect(auth, provider, browserPopupRedirectResolver);
        } catch (error) {
            console.error("Google redirect start error:", error);
            setErrorMsg(getFriendlyAuthError(error));
            setLoading(false);
        }
    };

    const handleGoogleAuth = async () => {
        if (loading) return;
        setErrorMsg("");
        setShowRedirectFallback(false);
        setLoading(true);
        try {
            const response = await signInWithPopup(
                auth,
                provider,
                browserPopupRedirectResolver
            );
            await syncUserWithBackend(response.user);
        } catch (error) {
            console.error("Google popup auth error:", error);
            if (
                error?.code === "auth/popup-blocked" ||
                error?.code === "auth/operation-not-supported-in-this-environment"
            ) {
                await handleGoogleRedirect();
                return;
            }
            setErrorMsg(getFriendlyAuthError(error));
            setShowRedirectFallback(Boolean(error?.code?.startsWith("auth/")));
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen overflow-hidden bg-white text-black px-8">

            <motion.header
                initial={{ opacity: 0, y: -15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 1.5 }}
                className="max-w-7xl mx-auto mt-8 rounded-2xl bg-black/80 backdrop-blur-xl border
               border-white/10 px-8 py-6 shadow-[0_20px_45px_rgba(0,0,0,0.6)]">

                <h1 className="text-2xl font-bold bg-linear-to-r from-white via-gray-300 to-white 
                    bg-clip-text text-transparent">ExamNote AI</h1>

                <p className="text-sm text-gray-300 mt-1">AI-powered exam-oriented notes & revision </p>
            </motion.header>


            <main className=" max-w-7xl mx-auto grid grid-cols-1 py-10 lg:grid-cols-2 gap-20 items-center">

                {/* LEFT CONTENT */}
                <motion.div
                    initial={{ opacity: 0, x: -60 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.7 }}>

                    <h1 className="text-5xl lg:text-6xl font-extrabold leading-tight bg-gradient-to-br
                       from-black/90 via-black/60 to-black/90 bg-clip-text text-transparent
                    ">
                        Unlock Smart <br /> AI Notes
                    </h1>

                    <motion.button
                        type="button"
                        disabled={loading}
                        onClick={handleGoogleAuth}
                        whileHover={loading ? {} : { y: -2, scale: 1.02 }}
                        whileTap={loading ? {} : { scale: 0.97 }}
                        transition={{ type: "spring", stiffness: 200, damping: 18 }}
                        className="mt-10 px-10 py-3 rounded-xl flex items-center gap-3 cursor-pointer
                         disabled:opacity-60 disabled:cursor-not-allowed
                         bg-gradient-to-br from-black/90 via-black/60 to-black/90 border border-white/10 
                          text-white font-semibold text-lg shadow-[0_25px_60px_rgba(0,0,0,0.7)]">
                        <FcGoogle size={22} />
                        {loading ? "Signing in..." : "Continue with Google"}
                    </motion.button>

                    {errorMsg && (
                        <div className="mt-4 max-w-xl rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                            <p>{errorMsg}</p>
                            {showRedirectFallback && (
                                <button
                                    type="button"
                                    disabled={loading}
                                    onClick={handleGoogleRedirect}
                                    className="mt-2 font-semibold underline cursor-pointer hover:text-red-900">
                                    Popup not opening? Try Google redirect sign-in
                                </button>
                            )}
                        </div>
                    )}

                    <p className="mt-6 max-w-xl text-lg bg-gradient-to-br from-gray-700 via-gray-500/80
                       to-gray-700 bg-clip-text text-transparent"
                    >You get <span className="font-semibold">50 FREE credits</span> to create exam
                        notes, project notes, charts, graphs and download clean pdf - instantly using AI.
                    </p>

                    <p className="mt-4 text-sm text-gray-500">Start with 50 free credits. Upgrade anytime for more credits. Instant access</p>
                </motion.div>

                {/* RIGHT CONTENT */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                    <Feature icon="🎁" title="50 Free credits" des="Start with 50 credits to generates notes 
                       without paying"/>
                    <Feature icon="📘" title="Exam Notes" des="High-yield, revision-ready exam oriented notes" />
                    <Feature icon="📂" title="Project Notes" des="Will-structured documentation for 
                        assignments & projects"/>
                    <Feature icon="📊" title="Charts & Graphs" des="Auto-generated diagrams, charts and flow graphs" />
                    <Feature icon="⬇️" title="Free PDF Download" des="Download clean, printable PDFs instantly" />
                </div>
            </main>
        </div>
    )
}

function Feature({ icon, title, des }) {
    return (
        <motion.div
            whileHover={{ y: -12, rotateX: -8, rotateY: 8, scale: 1.005 }}
            transition={{ type: "spring", stiffness: 200, damping: 18 }}
            className="relative rounded-2xl p-6 bg-gradient-to-br from-black/90 via-black/80 to-black/90
            backdrop-blur-2xl border border-white/10 shadow-[0_30px_80px_rgba(0,0,0,0.7)] text-white"
            style={{ transformStyle: "preserve-3d" }}>


            <div className="relative z-10" style={{ transform: "translateZ(30px)" }}>
                <div className="text-4xl mb-3">{icon}</div>
                <h3 className="text-lg font-semibold mb-2">{title}</h3>
                <p className="text-gray-300 text-sm leading-relaxed">{des}</p>
            </div>

        </motion.div>
    )
}

export default Auth;
