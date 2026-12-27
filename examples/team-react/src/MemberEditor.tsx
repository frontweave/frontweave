import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import type { Member, MemberChanges } from '@demo/platform';
import { useLeaveGuard, useNavigator, usePlatform } from 'mfe-flow/react';
import LeaveDialog from './LeaveDialog';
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
	const [sending, setSending] = useState(false);
	const [failed, setFailed] = useState(false);
	const openRef = useRef(false);
	const leave = useLeaveGuard(!sending && differsFrom(values, member));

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
			<form onSubmit={submit}>
				<label>
					Prénom
					<input
						className="ui-input"
						name="firstName"
						required
						value={values.firstName}
						onChange={updateField('firstName')}
					/>
				</label>
				<label>
					Nom
					<input
						className="ui-input"
						name="lastName"
						required
						value={values.lastName}
						onChange={updateField('lastName')}
					/>
				</label>
				<label>
					E-mail
					<input
						className="ui-input"
						name="email"
						type="email"
						required
						value={values.email}
						onChange={updateField('email')}
					/>
				</label>
				<button className="ui-button" type="submit" disabled={sending}>
					Enregistrer
				</button>
			</form>
			{failed && <p role="alert">Enregistrement impossible</p>}
			{leave.isBlocked && <LeaveDialog onStay={leave.cancel} onLeave={leave.proceed} />}
		</>
	);
};

export default MemberEditor;
