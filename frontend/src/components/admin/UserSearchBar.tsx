'use client';

import {useEffect, useRef, useState} from 'react';
import {Search, X} from 'lucide-react';
import {
	InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput,
} from '@/components/ui/input-group';

interface UserSearchBarProps {
	query: string;
	onSearch: (query: string) => void;
}

export function UserSearchBar({query, onSearch}: UserSearchBarProps) {
	const [value, setValue] = useState(query);
	const input = useRef<HTMLInputElement>(null);
	const [previousQuery, setPreviousQuery] = useState(query);

	if (previousQuery !== query) {
		setPreviousQuery(query);
		setValue(query);
	}

	useEffect(() => {
		if (value.trim() === query) {
			return;
		}
		const timer = window.setTimeout(() => {
			onSearch(value.trim());
		}, 350);
		return () => {
			window.clearTimeout(timer);
		};
	}, [value, query, onSearch]);

	return (
		<form role="search" onSubmit={(event) => {
			event.preventDefault();
			onSearch(value.trim());
		}}>
			<InputGroup>
				<InputGroupInput ref={input} aria-label="Search users" maxLength={100}
					placeholder="Search users by name, email or ID" value={value}
					onChange={(event) => {
						setValue(event.target.value);
					}} />
				<InputGroupAddon><Search /></InputGroupAddon>
				{value && (
					<InputGroupAddon align="inline-end">
						<InputGroupButton size="icon-sm" aria-label="Clear search" onClick={() => {
							setValue('');
							onSearch('');
							input.current?.focus();
						}}>
							<X />
						</InputGroupButton>
					</InputGroupAddon>
				)}
			</InputGroup>
		</form>
	);
}
