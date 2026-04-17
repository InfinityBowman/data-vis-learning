import reposData from './repos.json'
import pi4IssuesData from './pi4micronaut-issues.json'

export type Repo = {
  name: string
  full_name: string
  description: string | null
  language: string | null
  stars: number
  forks: number
  open_issues: number
  size: number
  created_at: string
  updated_at: string
  pushed_at: string
  license: string | null
  topics: string[]
  default_branch: string
}

export type IssueOrPR = {
  number: number
  state: 'open' | 'closed'
  title: string
  created_at: string
  closed_at: string | null
  is_pr: boolean
  labels: string[]
  comments: number
}

export const repos = reposData as unknown as Repo[]
export const pi4Issues = pi4IssuesData as unknown as IssueOrPR[]
