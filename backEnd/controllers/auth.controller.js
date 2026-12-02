import UserModel from "../models/user.model.js";
import { getToken } from "../utils/token.js";

const getCookieOptions = (req) => {
    const isHttps = req.secure || req.headers["x-forwarded-proto"] === "https" || process.env.NODE_ENV === "production";
    return {
        httpOnly: true,
        secure: isHttps,
        sameSite: isHttps ? "none" : "lax",
        path: "/",
        maxAge: 7 * 24 * 60 * 60 * 1000
    };
};

export const googleAuth = async(req, res) => {
    try {
        const { name, email } = req.body;
        if (!email) {
            return res.status(400).json({ message: "Email is required for Google authentication" });
        }
        const safeName = (name && name.trim()) || email.split("@")[0];
        let user = await UserModel.findOne({ email });
        if (!user) {
            user = await UserModel.create({
                name: safeName,
                email
            })
        }
        let token = await getToken(user._id);
<<<<<<< Updated upstream
        res.cookie("token", token, {
            httpOnly: true,
            secure: true,
            sameSite: "none",
            path:"/",
            maxAge: 7 * 24 * 60 * 60 * 1000
        })
=======
        res.cookie("token", token, getCookieOptions(req));
>>>>>>> Stashed changes

        return res.status(200).json(user)
    } catch (error) {
        return res.status(500).json({ message: `googleSignUp Error ${error}` })
    }
}



export const logOut = async(req, res) => {
    try {
        const { maxAge, ...clearOptions } = getCookieOptions(req);
        res.clearCookie("token", clearOptions);
        return res.status(200).json({ message: "LogOut Successfully" });
    } catch (error) {
        return res.status(500).json({ message: `LogOut Error ${error}` })
    }
}
