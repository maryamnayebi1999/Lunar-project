import test from 'node:test'
import assert from 'node:assert/strict'
import { apiUrl, isAiStudioOrLocalHost, isGithubPagesHost, sanitizeApiBase, shouldSkipRelativeApi } from './api'

test('apiUrl handles empty base, trailing slashes, and leading slashes cleanly', () => {
  assert.equal(apiUrl('/api/moon/chat', ''), '/api/moon/chat')
  assert.equal(apiUrl('api/moon/chat', ''), '/api/moon/chat')
  assert.equal(apiUrl('/api/moon/chat', 'https://lunar-api.example.com/'), 'https://lunar-api.example.com/api/moon/chat')
  assert.equal(apiUrl('/api/beauty/search', 'https://lunar-api.example.com///'), 'https://lunar-api.example.com/api/beauty/search')
  // Reject non-URL secrets accidentally placed in VITE_API_BASE
  assert.equal(sanitizeApiBase('AQ.Ab8RN6ExampleSecretKey'), '')
  assert.equal(apiUrl('/api/moon/chat', 'AQ.Ab8RN6ExampleSecretKey'), '/api/moon/chat')
  assert.equal(sanitizeApiBase('javascript:alert(1)'), '')
})

test('isGithubPagesHost, isAiStudioOrLocalHost, and shouldSkipRelativeApi behave safely', () => {
  assert.equal(isGithubPagesHost('roya.github.io'), true)
  assert.equal(isGithubPagesHost('github.io'), true)
  assert.equal(isGithubPagesHost('localhost'), false)
  assert.equal(isGithubPagesHost('example.com'), false)

  assert.equal(isAiStudioOrLocalHost('localhost'), true)
  assert.equal(isAiStudioOrLocalHost('ais-dev-demo.europe-west2.run.app'), true)
  assert.equal(isAiStudioOrLocalHost('demo.scf.usercontent.goog'), true)
  assert.equal(isAiStudioOrLocalHost('aistudio.google.com'), true)
  assert.equal(isAiStudioOrLocalHost('roya.github.io'), false)

  // Skip guaranteed-404 relative /api/* on GitHub Pages when no valid backend URL is set
  assert.equal(shouldSkipRelativeApi('', 'roya.github.io'), true)
  assert.equal(shouldSkipRelativeApi('AQ.Ab8RN6ExampleSecretKey', 'roya.github.io'), true)
  // Do NOT skip when a valid hosted backend URL is explicitly passed
  assert.equal(shouldSkipRelativeApi('https://lunar-api.example.com', 'roya.github.io'), false)
  // Do NOT skip on localhost / full-stack dev server
  assert.equal(shouldSkipRelativeApi('', 'localhost'), false)
})
