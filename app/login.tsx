// Placeholder Log In screen. The Figma design ("Log In", 130:160) replaces it in feat/auth.

import { signInWithEmailAndPassword } from 'firebase/auth';

import AuthForm from '@/components/AuthForm';
import { auth } from '@/firebaseConfig';

export default function Login() {
  return (
    <AuthForm
      title="Log In"
      submitLabel="Log In"
      onSubmit={async (email, password) => {
        await signInWithEmailAndPassword(auth, email, password);
      }}
    />
  );
}
