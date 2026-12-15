import { Suspense } from 'react';
import EmailRegisterClient from './EmailRegisterClient';

export default function RegisterPage() {
  return <Suspense fallback={null}><EmailRegisterClient /></Suspense>;
}
