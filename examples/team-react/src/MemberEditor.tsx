import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import type { Member, MemberChanges } from '@demo/platform';
import { useLeaveGuard, useNavigator, usePlatform } from 'frontweave/react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import LeaveDialog from './LeaveDialog';
import ServiceSelect, { DEFAULT_SERVICE, type Service } from './ServiceSelect';
import { memberName } from './member';
import { memberBreadcrumbs } from './memberBreadcrumbs';
import styles from './TeamApp.module.css';
import { useUpdateMemberMutation } from './teamApi';

type MemberEditorProps = { member: Member };

const toChanges = (member: Member): MemberChanges => ({
	firstName: member.firstName,
	lastName: member.lastName,
	email: member.email,
});

const differsFrom = (values: MemberChanges, member: Member): boolean =>
	values.firstName !== member.firstName || values.lastName !== member.lastName || values.email !== member.email;

const MemberEditor = ({ member }: MemberEditorProps) => {
	const platform = usePlatform();
	const navigator = useNavigator();
	const [updateMember] = useUpdateMemberMutation();
	const navigate = useNavigate();
	const [values, setValues] = useState<MemberChanges>(() => toChanges(member));
	const [service, setService] = useState<Service>(DEFAULT_SERVICE);
	const [sending, setSending] = useState(false);
	const [failed, setFailed] = useState(false);
	const openRef = useRef(false);
	const isDirty = differsFrom(values, member) || service !== DEFAULT_SERVICE;
	const leave = useLeaveGuard(!sending && isDirty);

	useEffect(() => {
		openRef.current = true;
		return () => {
			openRef.current = false;
		};
	}, []);

	useEffect(
		() => platform.setBreadcrumbs(memberBreadcrumbs(navigator, member, { label: 'Modifier' })),
		[platform, navigator, member],
	);

	const updateField = (field: keyof MemberChanges) => (event: ChangeEvent<HTMLInputElement>) => {
		const { value } = event.target;
		setValues((current) => ({ ...current, [field]: value }));
	};

	const submit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		setSending(true);
		setFailed(false);
		void updateMember({ id: member.id, changes: values }).unwrap().then(
			(saved) => {
				platform.notify('Membre enregistré');
				if (openRef.current) {
					void navigate(`/${member.id}`, { replace: true, state: { member: saved } });
				}
			},
			() => {
				setSending(false);
				setFailed(true);
			},
		);
	};

	return (
		<>
			<h2 className={styles.title}>{`Modifier ${memberName(member)}`}</h2>
			<form className="team:grid team:max-w-sm team:gap-4" onSubmit={submit}>
				<div className="team:grid team:gap-2">
					<Label htmlFor="member-first-name">Prénom</Label>
					<Input
						id="member-first-name"
						name="firstName"
						required
						value={values.firstName}
						onChange={updateField('firstName')}
					/>
				</div>
				<div className="team:grid team:gap-2">
					<Label htmlFor="member-last-name">Nom</Label>
					<Input
						id="member-last-name"
						name="lastName"
						required
						value={values.lastName}
						onChange={updateField('lastName')}
					/>
				</div>
				<div className="team:grid team:gap-2">
					<Label htmlFor="member-email">E-mail</Label>
					<Input
						id="member-email"
						name="email"
						type="email"
						required
						value={values.email}
						onChange={updateField('email')}
					/>
				</div>
				<ServiceSelect value={service} onValueChange={setService} />
				<Button className="team:justify-self-start" type="submit" disabled={sending}>
					Enregistrer
				</Button>
			</form>
			{failed && <p role="alert" className="team:text-sm team:text-destructive">Enregistrement impossible</p>}
			<LeaveDialog open={leave.isBlocked} onStay={leave.cancel} onLeave={leave.proceed} />
		</>
	);
};

export default MemberEditor;
