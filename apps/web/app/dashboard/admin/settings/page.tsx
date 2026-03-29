'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import {
  Settings, Shield, Clock, Bell, FileCheck, Users, Lock, Globe,
} from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

interface SettingToggleProps {
  label: string;
  description: string;
  value: boolean;
  onChange: (v: boolean) => void;
}

function SettingToggle({ label, description, value, onChange }: SettingToggleProps) {
  return (
    <div className="flex items-center justify-between py-3 border-b border-slate-100 last:border-0">
      <div>
        <p className="text-sm font-medium text-slate-700">{label}</p>
        <p className="text-xs text-slate-400 mt-0.5">{description}</p>
      </div>
      <button
        type="button"
        onClick={() => onChange(!value)}
        className={`relative w-11 h-6 rounded-full transition-colors ${value ? 'bg-[#2E75B6]' : 'bg-slate-200'}`}
      >
        <span
          className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow transition-all ${value ? 'left-6' : 'left-1'}`}
        />
      </button>
    </div>
  );
}

interface SectionProps {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
}

function Section({ icon, title, children }: SectionProps) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-2">
          <span className="text-[#2E75B6]">{icon}</span>
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

export default function AdminSettingsPage() {
  // Gouvernance
  const [quorumPercent, setQuorumPercent] = useState('60');
  const [autoAdvance, setAutoAdvance] = useState(true);
  const [requireAllVotes, setRequireAllVotes] = useState(false);
  const [allowAbstention, setAllowAbstention] = useState(false);

  // Sécurité & accès
  const [selfRegister, setSelfRegister] = useState(true);
  const [requireAdminApproval, setRequireAdminApproval] = useState(false);
  const [sessionTimeout, setSessionTimeout] = useState('60');
  const [twoFactor, setTwoFactor] = useState(false);

  // Fichiers & livrables
  const [allowFileDelete, setAllowFileDelete] = useState(true);
  const [allowOwnerDeleteDeliverable, setAllowOwnerDeleteDeliverable] = useState(true);
  const [maxFileSizeMb, setMaxFileSizeMb] = useState('50');
  const [allowedFileTypes, setAllowedFileTypes] = useState('pdf,docx,xlsx,pptx,png,jpg,jpeg,zip');

  // Notifications
  const [emailNotif, setEmailNotif] = useState(false);
  const [weeklyDigest, setWeeklyDigest] = useState(true);
  const [notifyOnVote, setNotifyOnVote] = useState(true);
  const [notifyOnMilestone, setNotifyOnMilestone] = useState(true);

  // Délais
  const [milestoneWarningDays, setMilestoneWarningDays] = useState('7');
  const [autoArchiveDays, setAutoArchiveDays] = useState('365');

  function handleSave() {
    toast.success('Paramètres enregistrés (simulation — persistance à implémenter)');
  }

  return (
    <>
      <Header title="Paramètres" subtitle="Configuration globale de la plateforme TTMFlow" />
      <div className="flex-1 p-6 space-y-6 max-w-3xl">

        {/* Gouvernance & votes */}
        <Section icon={<Shield size={18} />} title="Gouvernance & Votes">
          <div className="space-y-1">
            <div className="py-3 border-b border-slate-100">
              <label className="text-sm font-medium text-slate-700 block mb-1">
                Quorum minimum (%)
              </label>
              <p className="text-xs text-slate-400 mb-2">
                Pourcentage de membres devant voter pour que la décision soit valide.
              </p>
              <Input
                id="quorum"
                type="number"
                min={1} max={100}
                value={quorumPercent}
                onChange={(e) => setQuorumPercent(e.target.value)}
                className="w-24"
              />
            </div>
            <SettingToggle
              label="Avancement automatique après GO"
              description="Le projet passe automatiquement au jalon suivant quand le vote est GO."
              value={autoAdvance}
              onChange={setAutoAdvance}
            />
            <SettingToggle
              label="Exiger le vote de tous les membres"
              description="Le vote n'est clos que quand tous les membres ont voté (désactive le quorum partiel)."
              value={requireAllVotes}
              onChange={setRequireAllVotes}
            />
            <SettingToggle
              label="Autoriser l'abstention"
              description="Les membres peuvent s'abstenir sans bloquer le quorum."
              value={allowAbstention}
              onChange={setAllowAbstention}
            />
          </div>
        </Section>

        {/* Sécurité & accès */}
        <Section icon={<Lock size={18} />} title="Sécurité & Accès">
          <div className="space-y-1">
            <SettingToggle
              label="Inscription libre"
              description="Les utilisateurs peuvent créer un compte sans invitation."
              value={selfRegister}
              onChange={setSelfRegister}
            />
            <SettingToggle
              label="Approbation administrateur requise"
              description="Tout nouveau compte doit être approuvé par un admin avant de pouvoir se connecter."
              value={requireAdminApproval}
              onChange={setRequireAdminApproval}
            />
            <SettingToggle
              label="Double authentification (2FA)"
              description="Exige un code OTP en plus du mot de passe pour les membres de comité et admins."
              value={twoFactor}
              onChange={setTwoFactor}
            />
            <div className="py-3">
              <label className="text-sm font-medium text-slate-700 block mb-1">
                Expiration de session (minutes)
              </label>
              <p className="text-xs text-slate-400 mb-2">
                L'utilisateur est déconnecté automatiquement après cette durée d'inactivité.
              </p>
              <Input
                id="session-timeout"
                type="number"
                min={5}
                value={sessionTimeout}
                onChange={(e) => setSessionTimeout(e.target.value)}
                className="w-28"
              />
            </div>
          </div>
        </Section>

        {/* Fichiers & livrables */}
        <Section icon={<FileCheck size={18} />} title="Fichiers & Livrables">
          <div className="space-y-1">
            <SettingToggle
              label="Autoriser la suppression de fichiers"
              description="Les propriétaires de projets peuvent supprimer les fichiers joints aux livrables."
              value={allowFileDelete}
              onChange={setAllowFileDelete}
            />
            <SettingToggle
              label="Autoriser la suppression de livrables"
              description="Le porteur du projet peut supprimer un livrable en brouillon."
              value={allowOwnerDeleteDeliverable}
              onChange={setAllowOwnerDeleteDeliverable}
            />
            <div className="py-3 border-b border-slate-100">
              <label className="text-sm font-medium text-slate-700 block mb-1">
                Taille max des fichiers (Mo)
              </label>
              <Input
                id="max-file"
                type="number"
                min={1}
                value={maxFileSizeMb}
                onChange={(e) => setMaxFileSizeMb(e.target.value)}
                className="w-28"
              />
            </div>
            <div className="py-3">
              <label className="text-sm font-medium text-slate-700 block mb-1">
                Types de fichiers autorisés
              </label>
              <p className="text-xs text-slate-400 mb-2">Extensions séparées par des virgules.</p>
              <Input
                id="file-types"
                value={allowedFileTypes}
                onChange={(e) => setAllowedFileTypes(e.target.value)}
              />
            </div>
          </div>
        </Section>

        {/* Notifications */}
        <Section icon={<Bell size={18} />} title="Notifications">
          <div className="space-y-1">
            <SettingToggle
              label="Notifications par e-mail"
              description="Envoyer des e-mails en plus des notifications in-app (nécessite SMTP configuré)."
              value={emailNotif}
              onChange={setEmailNotif}
            />
            <SettingToggle
              label="Digest hebdomadaire"
              description="Envoyer un récapitulatif chaque semaine aux porteurs de projets."
              value={weeklyDigest}
              onChange={setWeeklyDigest}
            />
            <SettingToggle
              label="Notifier lors d'un vote"
              description="Le porteur reçoit une notification à chaque vote de comité."
              value={notifyOnVote}
              onChange={setNotifyOnVote}
            />
            <SettingToggle
              label="Notifier lors d'un changement de jalon"
              description="Toutes les parties prenantes sont notifiées lors d'un avancement de jalon."
              value={notifyOnMilestone}
              onChange={setNotifyOnMilestone}
            />
          </div>
        </Section>

        {/* Délais & archivage */}
        <Section icon={<Clock size={18} />} title="Délais & Archivage">
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-slate-700 block mb-1">
                Alerte jalon en retard (jours avant échéance)
              </label>
              <p className="text-xs text-slate-400 mb-2">
                Une notification est envoyée X jours avant la date limite d'un jalon.
              </p>
              <Input
                id="warning-days"
                type="number"
                min={1}
                value={milestoneWarningDays}
                onChange={(e) => setMilestoneWarningDays(e.target.value)}
                className="w-28"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-slate-700 block mb-1">
                Archivage automatique (jours après clôture)
              </label>
              <p className="text-xs text-slate-400 mb-2">
                Les projets clôturés sont archivés automatiquement après ce délai.
              </p>
              <Input
                id="archive-days"
                type="number"
                min={30}
                value={autoArchiveDays}
                onChange={(e) => setAutoArchiveDays(e.target.value)}
                className="w-28"
              />
            </div>
          </div>
        </Section>

        <div className="flex justify-end pb-6">
          <Button onClick={handleSave}>
            <Settings size={14} />
            Enregistrer les paramètres
          </Button>
        </div>
      </div>
    </>
  );
}
