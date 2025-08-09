import React, { useContext, useEffect } from 'react';
import { Switch, Route, Redirect } from 'react-router-dom';
import { CssBaseline } from '@mui/material';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import AuthContext from '.contexts/AuthContext';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import BoardPage from './pages/BoardPage';
import ProfilePage from './pages/ProfilePage';
import Navbar from './components/layout/Navbar';
import Notification from './components/layout/Notification';
import { getDesignTokens } from './styles/theme';

function App() {
    const { user, themeMode } = useContext(AuthContext);

    const theme = createTheme(getDesignTokens(themeMode));

    return (
        <ThemeProvider theme={theme}>
            <CssBaseline />
            <div className="app">
                {user && <Navbar />}
                <Notification />
                <ToastContainer
                    position="top-right"
                    autoClose={5000}
                    hideProgressBar={false}
                    newestOnTop={false}
                    closeOnClick
                    rtl={false}
                    pauseOnFocusLoss
                    draggable
                    pauseOnHover
                />
                <Switch>
                    <Route exact path="/login" component={LoginPage} />
                    <Route exact path="/register" component={RegisterPage} />
                    <PrivateRoute exact path="/" component={HomePage} />
                    <PrivateRoute exact path="/profile" component={ProfilePage} />
                    <PrivateRoute exact path="/board" component={BoardPage} />
                    <Redirect from="*" to="/" />
                </Switch>
            </div>
        </ThemeProvider>
    );
}

export default App;