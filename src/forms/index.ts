// The living forms, in the order they are offered.
import { aurora } from './aurora';
import { flower } from './flower';
import { jellyfish } from './jellyfish';
import { neurons } from './neurons';
import { vine } from './vine';
import type { Form } from '../types';

export const forms: Record<string, Form> = { vine, neurons, flower, jellyfish, aurora };
