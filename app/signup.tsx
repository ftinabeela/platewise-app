// Placeholder Sign Up screen. The Figma design ("Sign Up", 130:198), Profile Setup and the
// users/{uid} document are added in feat/auth.

import { createUserWithEmailAndPassword } from 'firebase/auth';

import AuthForm from '@/components/AuthForm';
import { auth } from '@/firebaseConfig';

export default function Signup() {
  return (
    <AuthForm
      title="Sign Up"
      submitLabel="Create account"
      onSubmit={async (email, password) => {
        await createUserWithEmailAndPassword(auth, email, password);
      }}
    />
  );
}
