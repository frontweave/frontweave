import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { updateMember, type Member, type MemberChanges } from '@demo/platform';
import { memberName } from './member';
import { memberBreadcrumbs } from './memberBreadcrumbs';
import styles from './TeamApp.module.css';
import { useTeam } from './TeamContext';

type MemberEditorProps = { member: Member };

const toChanges = (member: Member): MemberChanges => ({
	firstName: member.firstName,
	lastName: member.lastName,
	email: member.email,
});

const MemberEditor = ({ member }: MemberEditorProps) => {
	const { platform, navigator } = useTeam();
	const navigate = useNavigate();
	const [values, setValues] = useState<MemberChanges>(() => toChanges(member));
	const [sending, setSending] = useState(false);
	const [failed, setFailed] = useState(false);
	const openRef = useRef(false);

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
		void updateMember(platform.session, member.id, values).then(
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
		</>
	);
};

export default MemberEditor;
