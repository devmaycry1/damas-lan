import {createTheme} from '@mui/material/styles';

const theme = createTheme({
    palette: {
        mode: 'light',
        primary: {
            main: '#2e5e4e',
        },
        secondary: {
            main: '#8c5a3c',
        },
        background: {
            default: '#f4f1ea',
            paper: '#ffffff',
        },
    },
    typography: {
        fontFamily: '"Inter", sans-serif',
    },
    shape: {
        borderRadius: 10,
    },
});

export default theme;