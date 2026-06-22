import { login, register, getMe, logout } from "../services/auth.api";
import { useContext, useEffect } from "react";
import { AuthContext } from "../auth.context";

export const useAuth = () => {
    const context = useContext(AuthContext);
    const { user, setUser, loading, setLoading } = context;

    async function handleRegister(data) {
        try {
            setLoading(true);
            const res = await register(data);
            setUser(res.user);
        } catch (error) {
            console.log(error);
        } finally {
            setLoading(false);
        }
    }

    async function handleLogin(data) {
        try {
            setLoading(true);
            const res = await login(data);
            setUser(res.user);
        } catch (error) {
            console.log(error);
        } finally {
            setLoading(false);
        }
    }

   async function handleGetMe() {
    try {
        setLoading(true);
        const data = await getMe();
        setUser(data.user);
    } catch (error) {
        // only ignore 401
        if (error.response?.status !== 401) {
            console.error(error);
        }
        setUser(null);
    } finally {
        setLoading(false);
    }
}

    async function handleLogout() {
        try {
            setLoading(true);
            await logout();
            setUser(null);
        } catch (error) {
            console.log(error);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        handleGetMe();
    }, []);

    return {
        user,
        loading,
        handleRegister,
        handleLogin,
        handleLogout,
        handleGetMe
    };
};