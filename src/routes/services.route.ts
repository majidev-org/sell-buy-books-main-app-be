import { Route } from "../types";

export const services: Route[] = [
	{
		route: "/auth",
		target: "http://localhost:3001/auth",
		rateLimit: {
			windowMs: 1 * 60 * 1000,
			max: 5
		},
		authRequired: false
	},
	{
		route: "/books",
		target: "http://localhost:3002/books",
		rateLimit: {
			windowMs: 1 * 60 * 1000,
			max: 5000
		},
		authRequired: true
	},
	{
		route: "/users",
		target: "http://localhost:3009/users",
		rateLimit: {
			windowMs: 1 * 60 * 1000,
			max: 5000
		},
		authRequired: false
	}
];
