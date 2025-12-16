import React, { useState } from 'react';
import { Layers, ArrowRight, Lock, User, ShieldAlert, KeyRound } from 'lucide-react';

interface LoginScreenProps {
  onLogin: (name: string, key: string, isSetup: boolean) => void;
  isFirstRun: boolean;
  error?: string;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onLogin, isFirstRun, error }) => {
  const [name, setName] = useState('');
  const [accessKey, setAccessKey] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim() && accessKey.trim()) {
      onLogin(name, accessKey, isFirstRun);
    }
  };

  return (
    <div className="h-screen w-screen bg-[#0D0D12] flex items-center justify-center overflow-hidden relative">
      
      {/* Background Elements */}
      <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-20"></div>
      <div className="absolute top-[-20%] right-[-10%] w-[600px] h-[600px] bg-primary/20 rounded-full blur-[120px]"></div>
      <div className="absolute bottom-[-20%] left-[-10%] w-[500px] h-[500px] bg-accent/10 rounded-full blur-[100px]"></div>

      <div className="z-10 w-full max-w-md p-8">
        <div className="flex flex-col items-center text-center mb-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
          <div className="w-16 h-16 bg-gradient-to-br from-primary to-primary-hover rounded-2xl flex items-center justify-center text-white shadow-2xl shadow-primary/30 mb-6 rotate-3">
             <Layers className="w-8 h-8" />
          </div>
          <h1 className="text-4xl font-bold text-white mb-2 tracking-tight">
            {isFirstRun ? 'Configurar TaskFlow' : 'Bienvenido a TaskFlow'}
          </h1>
          <p className="text-gray-400 text-lg">
            {isFirstRun ? 'Crea la cuenta de Administrador para comenzar.' : 'Ingresa tus credenciales para acceder.'}
          </p>
        </div>

        <div className="bg-surface/50 backdrop-blur-xl border border-border p-8 rounded-2xl shadow-2xl animate-in fade-in zoom-in duration-500 delay-150">
          {error && (
            <div className="mb-4 p-3 bg-rose-900/30 border border-rose-800 rounded-lg flex items-center gap-2 text-rose-300 text-sm">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                {error}
            </div>
          )}
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-gray-300 mb-2 flex items-center gap-2">
                <User className="w-4 h-4 text-accent" /> {isFirstRun ? 'Nombre del Administrador' : 'Nombre de Usuario'}
              </label>
              <input
                id="name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={isFirstRun ? "Ej. Admin Principal" : "Tu nombre"}
                className="w-full bg-[#0D0D12]/50 border border-border rounded-xl p-3 text-white placeholder-gray-600 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all"
                autoFocus
              />
            </div>

            <div>
              <label htmlFor="key" className="block text-sm font-medium text-gray-300 mb-2 flex items-center gap-2">
                {isFirstRun ? <Lock className="w-4 h-4 text-accent" /> : <KeyRound className="w-4 h-4 text-accent" />}
                {isFirstRun ? 'Crear Contraseña Maestra' : 'Clave de Acceso'}
              </label>
              <input
                id="key"
                type="password"
                value={accessKey}
                onChange={(e) => setAccessKey(e.target.value)}
                placeholder={isFirstRun ? "Crea una contraseña segura" : "Ingresa tu clave asignada"}
                className="w-full bg-[#0D0D12]/50 border border-border rounded-xl p-3 text-white placeholder-gray-600 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all font-mono"
              />
            </div>

            <button
              type="submit"
              disabled={!name.trim() || !accessKey.trim()}
              className={`w-full text-black font-bold py-3.5 rounded-xl transition-all transform active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 group mt-2 ${isFirstRun ? 'bg-accent hover:bg-accent/90' : 'bg-white hover:bg-gray-200'}`}
            >
              {isFirstRun ? 'Crear Admin y Entrar' : 'Iniciar Sesión'}
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </button>
          </form>

          {!isFirstRun && (
              <div className="mt-6 text-center">
                  <p className="text-xs text-gray-500">¿No tienes clave? Contacta al administrador.</p>
              </div>
          )}
        </div>
      </div>
    </div>
  );
};