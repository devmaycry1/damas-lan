import {createTheme} from '@mui/material/styles';

const theme = createTheme({
    palette: {
        mode: 'light',
        primary: {
            main: '#2E5E4E',
            contrastText: '#F6EDD9',
        },
        secondary: {
            main: '#FFC94D',
            contrastText: '#2A1D05',
        },
        error: {
            main: '#FF7A5C',
        },
        background: {
            default: '#1C3A30',
            paper: '#FBF7EE',
        },
        text: {
            primary: '#1F2421',
            secondary: '#4C5248',
        },
    },
    typography: {
        fontFamily: '"Inter", sans-serif',
        h1: {
            fontFamily: '"Fraunces", serif',
            fontWeight: 700,
        },
        h2: {
            fontFamily: '"Fraunces", serif',
            fontWeight: 700,
        },
        h3: {
            fontFamily: '"Fraunces", serif',
            fontWeight: 700,
        },
        h4: {
            fontFamily: '"Fraunces", serif',
            fontWeight: 700,
        },
        button: {
            textTransform: 'none',
            fontWeight: 600,
        },
    },
    shape: {
        borderRadius: 10,
    },
    components: {
        MuiButton: {
            styleOverrides: {
                root: {
                    minHeight: 48,
                    borderRadius: 10,
                    fontSize: '0.9375rem',
                    fontWeight: 600,
                    boxShadow: 'none',
                    '&:hover': {
                        boxShadow: 'none',
                    },
                },
            },
        },
        MuiOutlinedInput: {
            styleOverrides: {
                root: {
                    borderRadius: 10,
                    backgroundColor: '#FFFFFF',
                    minHeight: 48,
                    '& fieldset': {
                        borderColor: '#8A8577',
                    },
                },
            },
        },
    },
});

export default theme;