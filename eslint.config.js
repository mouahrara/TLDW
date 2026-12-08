import js from "@eslint/js";
import stylistic from "@stylistic/eslint-plugin";
import tseslint from "typescript-eslint";

export default tseslint.config(
	{ ignores: ["dist", "node_modules", "web-ext-artifacts"] },
	js.configs.recommended,
	{
		plugins: {
			"@stylistic": stylistic
		},
		rules: {
			"curly": ["error", "all"],
			"eqeqeq": "error",
			"no-var": "error",
			"prefer-const": "error",
			"no-restricted-syntax": [
				"error",
				{ selector: "YieldExpression", message: "yield is not allowed." },
				{ selector: ":function[generator=true]", message: "Generators are not allowed." }
			],
			"@stylistic/arrow-spacing": "error",
			"@stylistic/block-spacing": "error",
			"@stylistic/brace-style": ["error", "allman", { allowSingleLine: true }],
			"@stylistic/comma-spacing": "error",
			"@stylistic/eol-last": "error",
			"@stylistic/indent": ["error", "tab", { SwitchCase: 1 }],
			"@stylistic/keyword-spacing": "error",
			"@stylistic/no-mixed-spaces-and-tabs": "error",
			"@stylistic/no-multi-spaces": "error",
			"@stylistic/no-multiple-empty-lines": ["error", { max: 1 }],
			"@stylistic/no-trailing-spaces": "error",
			"@stylistic/quotes": ["error", "double", { avoidEscape: true }],
			"@stylistic/semi": "error",
			"@stylistic/space-before-blocks": "error",
			"@stylistic/space-infix-ops": "error",
			"@stylistic/space-unary-ops": "error",
			"@stylistic/type-annotation-spacing": "error"
		}
	},
	{
		files: ["**/*.ts"],
		extends: [tseslint.configs.strictTypeChecked],
		languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname } },
		rules: {
			"@typescript-eslint/no-explicit-any": "error",
			"@typescript-eslint/explicit-function-return-type": "error",
			"@typescript-eslint/typedef": ["error", {
				arrowParameter: true,
				memberVariableDeclaration: true,
				parameter: true,
				propertyDeclaration: true,
				variableDeclaration: true,
				variableDeclarationIgnoreFunction: false
			}],
			"@typescript-eslint/no-inferrable-types": "off",
			"@typescript-eslint/no-unnecessary-type-parameters": "off",
			"@typescript-eslint/restrict-template-expressions": ["error", { allowNumber: true }]
		}
	},
	{
		files: ["srcs/Assistant/Composer.ts"],
		rules: { "@typescript-eslint/no-deprecated": "off" }
	},
	{
		files: ["eslint.config.js"],
		languageOptions: { sourceType: "module" }
	}
);
