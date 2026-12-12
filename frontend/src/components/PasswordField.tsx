'use client';

import {useState, type ComponentProps} from 'react';
import {Eye, EyeOff} from 'lucide-react';
import {
	InputGroup,
	InputGroupAddon,
	InputGroupButton,
	InputGroupInput,
} from '@/components/ui/input-group';

type Props = ComponentProps<'input'> & {
	id: string;
	showRequirements?: boolean;
};

export function PasswordField({id, showRequirements, ...props}: Props) {
	const [visible, setVisible] = useState(false);

	return (
		<>
			<InputGroup>
				<InputGroupInput
					{...props}
					id={id}
					type={visible ? 'text' : 'password'}
					aria-describedby={showRequirements ? id + '-requirements' : undefined}
				/>
				<InputGroupAddon align="inline-end">
					<InputGroupButton
						size="icon-sm"
						aria-label={visible ? 'Hide password' : 'Show password'}
						aria-controls={id}
						disabled={props.disabled}
						onClick={() => {
							setVisible(!visible);
						}}>
						{visible ? <EyeOff /> : <Eye />}
					</InputGroupButton>
				</InputGroupAddon>
			</InputGroup>
			{showRequirements && (
				<p id={id + '-requirements'} className="text-xs text-muted-foreground">
					Use at least 8 characters with uppercase and lowercase letters, a number and a symbol. Maximum 72 bytes.
				</p>
			)}
		</>
	);
}
